import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import {
  canSpendOnIntake,
  checkRateLimit,
  getClientIp,
  MAX_INTAKE_INPUT_CHARS,
  recordIntakeSpend,
} from "@/lib/abuse-protection";
import { INTAKE_SYSTEM_PROMPT, validateAndNormalizeIntakeJson } from "@/lib/intake";

const GEMINI_TIMEOUT_MS = 15000;
const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-flash-lite-latest";

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          provider: {
            type: Type.STRING,
            enum: ["openai", "anthropic", "google", "mistral", "deepseek", "together"],
          },
          modelId: { type: Type.STRING },
          requestsPerMonth: { type: Type.NUMBER },
          avgInputTokens: { type: Type.NUMBER },
          avgOutputTokens: { type: Type.NUMBER },
          taskType: {
            type: Type.STRING,
            enum: ["chat", "classification", "summarisation", "codegen", "rag", "agentic"],
          },
          qualityRequirement: {
            type: Type.STRING,
            enum: ["frontier", "good_enough", "cheapest"],
          },
          repeatedPrefixPct: { type: Type.NUMBER },
          batchablePct: { type: Type.NUMBER },
          inferredFields: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          "label",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixPct",
          "batchablePct",
          "inferredFields",
        ],
      },
    },
    notes: { type: Type.STRING },
  },
  required: ["lines"],
};

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  // Per-IP rate limit: 12 requests per 15 minutes
  const rate = checkRateLimit("intake", ip, 12, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: `Too many AI intake requests from your IP. Please use the manual form below or retry in ${rate.retryAfterSec}s.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: { description?: unknown };
  try {
    body = (await req.json()) as { description?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, fallbackToManual: true, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < 10) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: false,
        error: "Please describe your workload in at least 10 characters.",
      },
      { status: 400 }
    );
  }

  if (description.length > MAX_INTAKE_INPUT_CHARS) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: false,
        error: `Description is too long (max ${MAX_INTAKE_INPUT_CHARS} characters).`,
      },
      { status: 400 }
    );
  }

  // Feature flag & key check (tool must still work with AI turned off)
  const aiEnabled = process.env.AI_INTAKE_ENABLED !== "false";
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!aiEnabled || !apiKey) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error:
          "Plain-English AI intake is currently disabled or unconfigured. Fill in the manual workload builder below.",
      },
      { status: 503 }
    );
  }

  // Hard daily spend cap check ($5/day default)
  const budget = canSpendOnIntake(0.005);
  if (!budget.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error:
          "Today's AI intake budget cap has been reached. Use the manual workload builder below — all cost calculations run locally without AI.",
      },
      { status: 503 }
    );
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const candidateModels =
    primaryModel === FALLBACK_GEMINI_MODEL
      ? [primaryModel]
      : [primaryModel, FALLBACK_GEMINI_MODEL];

  try {
    const ai = new GoogleGenAI({ apiKey });

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (const modelName of candidateModels) {
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("AI intake timed out")), GEMINI_TIMEOUT_MS)
        );

        response = await Promise.race([
          ai.models.generateContent({
            model: modelName,
            contents: `Workload description:\n"""\n${description}\n"""`,
            config: {
              systemInstruction: INTAKE_SYSTEM_PROMPT,
              temperature: 0.1,
              maxOutputTokens: 1500,
              responseMimeType: "application/json",
              responseSchema: GEMINI_RESPONSE_SCHEMA,
            },
          }),
          timeoutPromise,
        ]);
        break;
      } catch (err) {
        lastErr = err;
        console.error(`[TokenTrim intake] model ${modelName} failed:`, err);
      }
    }

    if (!response) {
      throw lastErr instanceof Error ? lastErr : new Error("All Gemini models failed");
    }

    const usage = response.usageMetadata;
    recordIntakeSpend(
      usage?.promptTokenCount ?? Math.ceil(description.length / 3) + 400,
      usage?.candidatesTokenCount ?? 450
    );

    const rawText = response.text;
    if (!rawText) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = validateAndNormalizeIntakeJson(rawText);

    return NextResponse.json({
      ok: true,
      lines: parsed.lines,
      notes: parsed.notes,
    });
  } catch (err) {
    console.error("[TokenTrim intake] fallback triggered:", err);
    const msg =
      err instanceof Error && err.message.includes("timed out")
        ? "AI intake timed out before responding. Switched to manual workload editor."
        : "AI intake could not parse a valid workload structure. Switched to manual workload editor.";

    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: msg,
      },
      { status: 502 }
    );
  }
}

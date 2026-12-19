import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import {
  enforceRateLimit,
  estimateIntakeReservationUsd,
  getClientIp,
  MAX_INTAKE_INPUT_CHARS,
  reserveIntakeBudget,
} from "@/lib/rateLimit";
import { INTAKE_SYSTEM_PROMPT, validateAndNormalizeIntakeJson } from "@/lib/intake";
import { INFERRED_WORKLOAD_FIELDS } from "@/types/workload";

export const runtime = "nodejs";
export const maxDuration = 30;

const GEMINI_TIMEOUT_MS = 10_000;
const MAX_OUTPUT_TOKENS = 1500;
const INTAKE_RATE_LIMIT = 10;
const INTAKE_RATE_WINDOW_MS = 60 * 60 * 1000;
const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-flash-lite-latest";
const SUPPORTED_GEMINI_MODELS = new Set([
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODEL,
]);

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
            enum: ["openai", "anthropic", "google", "mistral", "deepseek", "openrouter"],
          },
          modelId: { type: Type.STRING },
          requestsPerMonth: { type: Type.NUMBER },
          avgInputTokens: { type: Type.NUMBER },
          avgOutputTokens: { type: Type.NUMBER },
          taskType: {
            type: Type.STRING,
            enum: [
              "chat",
              "classification/extraction",
              "summarisation",
              "code generation",
              "RAG/Q&A",
              "agentic/multi-step",
            ],
          },
          qualityRequirement: {
            type: Type.STRING,
            enum: [
              "must stay frontier",
              "good enough is fine",
              "cheapest that works",
            ],
          },
          repeatedPrefixShare: { type: Type.NUMBER },
          batchableShare: { type: Type.NUMBER },
          inferredFields: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
              enum: [...INFERRED_WORKLOAD_FIELDS],
            },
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
          "repeatedPrefixShare",
          "batchableShare",
          "inferredFields",
        ],
      },
    },
    notes: { type: Type.STRING },
  },
  required: ["lines"],
};

function intakeGuardError(err: unknown): string {
  const message = err instanceof Error ? err.message : "";
  if (message.includes("SUPABASE_URL")) {
    return "AI intake needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on Vercel. Add both, redeploy, then try again — or edit the workload manually below.";
  }
  if (message.includes("rate limit") || message.includes("intake budget")) {
    return "AI intake could not check the shared usage limit. Run supabase/schema.sql in the Supabase SQL editor, then try again.";
  }
  return "AI intake is unavailable right now. Edit the workload manually below.";
}

export async function POST(req: NextRequest) {
  const aiEnabled = process.env.AI_INTAKE_ENABLED !== "false";
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!aiEnabled || !apiKey) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: !aiEnabled
          ? "Plain-English AI intake is disabled. Fill in the manual workload builder below."
          : "Plain-English AI intake needs GEMINI_API_KEY on the server. Add it to the server environment, or use the manual workload builder.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req.headers);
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
        fallbackToManual: true,
        error: `Description exceeds ${MAX_INTAKE_INPUT_CHARS} characters. Use the manual workload form instead.`,
      },
      { status: 400 }
    );
  }

  let rate: Awaited<ReturnType<typeof enforceRateLimit>>;
  try {
    rate = await enforceRateLimit(
      "intake",
      ip,
      INTAKE_RATE_LIMIT,
      INTAKE_RATE_WINDOW_MS
    );
  } catch (err) {
    console.error("[TokenTrim intake] rate limit failed:", err);
    return NextResponse.json(
      { ok: false, fallbackToManual: true, error: intakeGuardError(err) },
      { status: 503 }
    );
  }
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
  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  if (!SUPPORTED_GEMINI_MODELS.has(primaryModel)) {
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: "GEMINI_MODEL is not supported by the intake budget guard.",
      },
      { status: 503 }
    );
  }

  const candidateModels =
    primaryModel === FALLBACK_GEMINI_MODEL
      ? [primaryModel]
      : [primaryModel, FALLBACK_GEMINI_MODEL];
  const contents = `Workload description:\n"""\n${description}\n"""`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const deadline = Date.now() + GEMINI_TIMEOUT_MS;

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (const modelName of candidateModels) {
      let remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        lastErr = new Error("AI intake timed out");
        break;
      }

      let budget: Awaited<ReturnType<typeof reserveIntakeBudget>>;
      try {
        budget = await reserveIntakeBudget(
          estimateIntakeReservationUsd(
            contents,
            INTAKE_SYSTEM_PROMPT,
            MAX_OUTPUT_TOKENS
          )
        );
      } catch (err) {
        console.error("[TokenTrim intake] budget reservation failed:", err);
        return NextResponse.json(
          {
            ok: false,
            fallbackToManual: true,
            error: intakeGuardError(err),
          },
          { status: 503 }
        );
      }
      if (!budget.allowed) {
        return NextResponse.json(
          {
            ok: false,
            fallbackToManual: true,
            error:
              "Today's estimated AI intake spend cap of $5 has been reached. Use the manual workload builder below — all cost calculations run locally without AI.",
          },
          { status: 429 }
        );
      }

      remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        lastErr = new Error("AI intake timed out");
        break;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), remainingMs);
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            abortSignal: controller.signal,
            systemInstruction: INTAKE_SYSTEM_PROMPT,
            temperature: 0.1,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            responseMimeType: "application/json",
            responseSchema: GEMINI_RESPONSE_SCHEMA,
          },
        });
        break;
      } catch (err) {
        lastErr =
          Date.now() >= deadline ? new Error("AI intake timed out") : err;
        console.error(`[TokenTrim intake] model ${modelName} failed:`, err);
        if (Date.now() >= deadline) break;
      } finally {
        clearTimeout(timeout);
      }
    }

    if (!response) {
      throw lastErr instanceof Error ? lastErr : new Error("All Gemini models failed");
    }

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

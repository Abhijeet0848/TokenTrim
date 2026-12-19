import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { __resetAbuseStateForTests } from "../src/lib/rateLimit";
import { validateAndNormalizeIntakeJson } from "../src/lib/intake";

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: generateContentMock };

    constructor(options: { apiKey: string }) {
      void options;
    }
  },
  Type: {
    OBJECT: "OBJECT",
    ARRAY: "ARRAY",
    STRING: "STRING",
    NUMBER: "NUMBER",
  },
}));

import { POST } from "../src/app/api/intake/route";

const validLine = {
  label: "Support chatbot",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 350,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  inferredFields: ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"],
};

const previousEnvironment = {
  apiKey: process.env.GEMINI_API_KEY,
  aiEnabled: process.env.AI_INTAKE_ENABLED,
  model: process.env.GEMINI_MODEL,
};

function requestIntake() {
  return new NextRequest("http://localhost/api/intake", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      description: "We run a support chatbot for our customers.",
    }),
  });
}

describe("LLM intake validation and fallback", () => {
  beforeEach(() => {
    __resetAbuseStateForTests();
    generateContentMock.mockReset();
    process.env.GEMINI_API_KEY = "vitest-placeholder-key";
    process.env.AI_INTAKE_ENABLED = "true";
    delete process.env.GEMINI_MODEL;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(() => {
    vi.restoreAllMocks();
    if (previousEnvironment.apiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = previousEnvironment.apiKey;
    }
    if (previousEnvironment.aiEnabled === undefined) {
      delete process.env.AI_INTAKE_ENABLED;
    } else {
      process.env.AI_INTAKE_ENABLED = previousEnvironment.aiEnabled;
    }
    if (previousEnvironment.model === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = previousEnvironment.model;
    }
  });

  it("accepts valid structured output and preserves inferred fields", () => {
    const parsed = validateAndNormalizeIntakeJson(
      JSON.stringify({ lines: [validLine], notes: "Token counts were estimated." })
    );

    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].inferredFields).toEqual([
      "avgInputTokens",
      "avgOutputTokens",
      "repeatedPrefixShare",
    ]);
  });

  it("rejects malformed JSON, missing fields, negative tokens, and invalid shares", () => {
    expect(() => validateAndNormalizeIntakeJson("{not-json")).toThrow(
      /valid JSON/
    );
    expect(() => {
      const missingField: Record<string, unknown> = { ...validLine };
      delete missingField.avgInputTokens;
      validateAndNormalizeIntakeJson(
        JSON.stringify({ lines: [missingField] })
      );
    }).toThrow(/Schema validation failed/);
    expect(() =>
      validateAndNormalizeIntakeJson(
        JSON.stringify({
          lines: [{ ...validLine, avgOutputTokens: -1 }],
        })
      )
    ).toThrow(/Schema validation failed/);
    expect(() =>
      validateAndNormalizeIntakeJson(
        JSON.stringify({
          lines: [{ ...validLine, repeatedPrefixShare: 1.01 }],
        })
      )
    ).toThrow(/Schema validation failed/);
  });

  it("falls back to the manual form when the LLM request fails", async () => {
    generateContentMock.mockRejectedValue(new Error("network unavailable"));

    const response = await POST(requestIntake());
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body).toMatchObject({
      ok: false,
      fallbackToManual: true,
    });
    expect(body.error).toMatch(/manual workload editor/i);
  });

  it("explains the missing server API key before checking production storage", async () => {
    delete process.env.GEMINI_API_KEY;

    const response = await POST(requestIntake());
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toMatchObject({
      ok: false,
      fallbackToManual: true,
    });
    expect(body.error).toMatch(/GEMINI_API_KEY.*server/i);
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("aborts the timed-out LLM request and falls back to the manual form", async () => {
    vi.useFakeTimers();
    let requestSignal: AbortSignal | undefined;
    generateContentMock.mockImplementation(
      (request: { config: { abortSignal?: AbortSignal } }) =>
        new Promise<never>((_resolve, reject) => {
          requestSignal = request.config.abortSignal;
          requestSignal?.addEventListener(
            "abort",
            () => reject(new Error("request aborted")),
            { once: true }
          );
        })
    );

    const responsePromise = POST(requestIntake());
    await vi.waitFor(() =>
      expect(generateContentMock).toHaveBeenCalledTimes(1)
    );
    await vi.advanceTimersByTimeAsync(10_000);
    const response = await responsePromise;
    const body = await response.json();

    expect(requestSignal?.aborted).toBe(true);
    expect(response.status).toBe(502);
    expect(body).toMatchObject({
      ok: false,
      fallbackToManual: true,
    });
    expect(body.error).toMatch(/timed out/i);
  });
});

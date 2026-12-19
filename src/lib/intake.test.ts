import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  __resetAbuseStateForTests,
  canSpendOnIntake,
  checkRateLimit,
  reserveIntakeBudget,
} from "./abuse-protection";
import { validateAndNormalizeIntakeJson } from "./intake";
import { estimateIntakeReservationUsd, MAX_INTAKE_INPUT_CHARS } from "./rateLimit";

describe("LLM Intake Validation & Abuse Protection", () => {
  beforeEach(() => {
    __resetAbuseStateForTests();
  });

  it("parses valid structured JSON (even wrapped in markdown fences) and preserves inferredFields", () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "label": "Support Chatbot",
          "provider": "openai",
          "modelId": "gpt-6.3-astra",
          "requestsPerMonth": 40000,
          "avgInputTokens": 2000,
          "avgOutputTokens": 350,
          "taskType": "chat",
          "qualityRequirement": "good enough is fine",
          "repeatedPrefixShare": 0.6,
          "batchableShare": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"]
        }
      ],
      "notes": "Inferred typical support chat token lengths."
    }
    \`\`\``;

    const parsed = validateAndNormalizeIntakeJson(raw);
    assert.equal(parsed.lines.length, 1);
    assert.equal(parsed.lines[0].modelId, "gpt-6.3-astra");
    assert.ok(parsed.lines[0].inferredFields?.includes("avgInputTokens"));
  });

  it("rejects malformed JSON or out-of-range schema values", () => {
    assert.throws(() => validateAndNormalizeIntakeJson("not json at all"));

    const badSchema = JSON.stringify({
      lines: [
        {
          label: "Bad Line",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: -50,
          avgInputTokens: 1000,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good enough is fine",
          repeatedPrefixShare: 0.5,
          batchableShare: 0,
          inferredFields: [],
        },
      ],
    });
    assert.throws(() => validateAndNormalizeIntakeJson(badSchema));
  });

  it("uses a strict schema and tracks inferred field names", () => {
    const line = {
      label: "Support",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 1000,
      avgInputTokens: 100,
      avgOutputTokens: 20,
      taskType: "chat",
      qualityRequirement: "good enough is fine",
      repeatedPrefixShare: 0.2,
      batchableShare: 0,
      inferredFields: [],
    };
    const unexpectedKey = JSON.stringify({
      lines: [
        {
          ...line,
          unexpected: true,
        },
      ],
    });
    const invalidInferredField = JSON.stringify({
      lines: [{ ...line, inferredFields: ["notAWorkloadField"] }],
    });
    assert.throws(() => validateAndNormalizeIntakeJson(unexpectedKey));
    assert.throws(() => validateAndNormalizeIntakeJson(invalidInferredField));
  });

  it("snaps hallucinated model IDs to the provider default and marks modelId as inferred", () => {
    const unknownModel = JSON.stringify({
      lines: [
        {
          label: "Tagging",
          provider: "anthropic",
          modelId: "claude-imaginary-9000",
          requestsPerMonth: 100000,
          avgInputTokens: 500,
          avgOutputTokens: 30,
          taskType: "classification/extraction",
          qualityRequirement: "cheapest that works",
          repeatedPrefixShare: 0.2,
          batchableShare: 1,
          inferredFields: [],
        },
      ],
    });

    const parsed = validateAndNormalizeIntakeJson(unknownModel);
    assert.equal(parsed.lines[0].modelId, "claude-sonnet-5.5");
    assert.ok(parsed.lines[0].inferredFields?.includes("modelId"));
  });

  it("enforces IP rate limits and the reserved $5/day LLM budget", async () => {
    for (let i = 0; i < 3; i++) {
      assert.equal(checkRateLimit("intake", "1.2.3.4", 3, 60_000).allowed, true);
    }
    assert.equal(checkRateLimit("intake", "1.2.3.4", 3, 60_000).allowed, false);

    for (let i = 0; i < 1000; i++) {
      assert.equal((await reserveIntakeBudget()).allowed, true);
    }
    assert.equal((await reserveIntakeBudget()).allowed, false);
    assert.equal(canSpendOnIntake().allowed, false);
    assert.ok(canSpendOnIntake().limitUsd <= 5);
  });

  it("limits intake to 10 requests per IP per hour", () => {
    for (let i = 0; i < 10; i++) {
      assert.equal(
        checkRateLimit("hourly-intake", "5.6.7.8", 10, 60 * 60 * 1000).allowed,
        true
      );
    }
    assert.equal(
      checkRateLimit("hourly-intake", "5.6.7.8", 10, 60 * 60 * 1000).allowed,
      false
    );
  });

  it("estimates reservations from input and maximum output token counts", () => {
    assert.equal(MAX_INTAKE_INPUT_CHARS, 1000);
    const small = estimateIntakeReservationUsd("short", "system", 100);
    const larger = estimateIntakeReservationUsd("x".repeat(1000), "system", 1500);
    assert.ok(small >= 0.005);
    assert.ok(larger > small);
  });

  it("reserves the per-call maximum before consuming the daily budget", async () => {
    const first = await reserveIntakeBudget();
    assert.equal(first.allowed, true);
    assert.equal(first.reservedUsd, 0.005);
    assert.equal(first.limitUsd, 5);
  });

  it("reserves the caller's estimated cost without crossing the daily cap", async () => {
    const reserved = await reserveIntakeBudget(0.25);
    assert.equal(reserved.allowed, true);
    assert.equal(reserved.reservedUsd, 0.25);
    assert.equal(canSpendOnIntake(0.005).spentUsd, 0.25);
  });
});

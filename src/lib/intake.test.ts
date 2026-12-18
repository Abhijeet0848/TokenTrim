import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  __resetAbuseStateForTests,
  canSpendOnIntake,
  checkRateLimit,
  reserveIntakeBudget,
} from "./abuse-protection";
import { validateAndNormalizeIntakeJson } from "./intake";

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
          "qualityRequirement": "good_enough",
          "repeatedPrefixPct": 60,
          "batchablePct": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"]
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
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 50,
          batchablePct: 0,
          inferredFields: [],
        },
      ],
    });
    assert.throws(() => validateAndNormalizeIntakeJson(badSchema));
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
          taskType: "classification",
          qualityRequirement: "cheapest",
          repeatedPrefixPct: 20,
          batchablePct: 100,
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

  it("reserves the per-call maximum before consuming the daily budget", async () => {
    const first = await reserveIntakeBudget();
    assert.equal(first.allowed, true);
    assert.equal(first.reservedUsd, 0.005);
    assert.equal(first.limitUsd, 5);
  });
});

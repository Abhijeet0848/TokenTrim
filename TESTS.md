# Automated Tests

## How to run

```bash
npm test
```

`npm test` runs both the existing Node test suite and the Vitest suite under `tests/`.

| Test file | What it covers | How to run |
|---|---|---|
| `src/lib/cost-engine.test.ts` | Workload schema constraints, catalog coverage, baseline cost, sequential levers, quality filtering, aggregation, thresholds, and currency formatting. | `npm run test:node` |
| `src/lib/intake.test.ts` | Structured intake parsing, inferred fields, schema rejection, model-ID normalization, IP limits, and daily spend reservations. | `npm run test:node` |
| `src/lib/storage.test.ts` | Secure production configuration requirements and report-ID generation. | `npm run test:node` |
| `tests/costEngine.test.ts` | Baseline price math, cheapest qualifying model, cache-then-batch non-overlap, committed-capacity discount, low-savings classification, and high-savings classification. | `npx vitest run tests/costEngine.test.ts` |
| `tests/intake.test.ts` | Valid inferred output, malformed/missing/out-of-range input, and manual fallback after LLM failure or an aborted timeout. | `npx vitest run tests/intake.test.ts` |

`npm run test:node` compiles the existing TypeScript tests with `tsconfig.tests.json` before running them with `node --test`. `npm test` is the canonical command used by CI. Add a row whenever a test file is added or moved.

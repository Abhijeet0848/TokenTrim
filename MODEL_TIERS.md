# Model Quality Tiers

This is a judgment framework, not a benchmark claim. Fill each cell with a current model ID and evidence before treating the catalog placement as verified. Link an appropriate task-specific benchmark or official model document and record its checked date.

## Capability matrix

| Task type | Must stay frontier | Good enough is fine | Cheapest that works |
|---|---|---|---|
| `chat` | `[MODEL ID; BENCHMARK/DOC URL; YYYY-MM-DD]` | `[MODEL ID; EVIDENCE URL; YYYY-MM-DD]` | `[MODEL ID; EVIDENCE URL; YYYY-MM-DD]` |
| `classification/extraction` | `[MODEL ID; TASK EVAL/DOC URL; YYYY-MM-DD]` | `[MODEL ID; TASK EVAL/DOC URL; YYYY-MM-DD]` | `[MODEL ID; TASK EVAL/DOC URL; YYYY-MM-DD]` |
| `summarisation` | `[MODEL ID; TASK EVAL/DOC URL; YYYY-MM-DD]` | `[MODEL ID; TASK EVAL/DOC URL; YYYY-MM-DD]` | `[MODEL ID; TASK EVAL/DOC URL; YYYY-MM-DD]` |
| `code generation` | `[MODEL ID; CODING BENCHMARK/DOC URL; YYYY-MM-DD]` | `[MODEL ID; CODING BENCHMARK/DOC URL; YYYY-MM-DD]` | `[MODEL ID; CODING BENCHMARK/DOC URL; YYYY-MM-DD]` |
| `RAG/Q&A` | `[MODEL ID; GROUNDED-QA EVAL/DOC URL; YYYY-MM-DD]` | `[MODEL ID; GROUNDED-QA EVAL/DOC URL; YYYY-MM-DD]` | `[MODEL ID; GROUNDED-QA EVAL/DOC URL; YYYY-MM-DD]` |
| `agentic/multi-step` | `[MODEL ID; TOOL-USE BENCHMARK/DOC URL; YYYY-MM-DD]` | `[MODEL ID; TOOL-USE BENCHMARK/DOC URL; YYYY-MM-DD]` | `[MODEL ID; TOOL-USE EVAL/DOC URL; YYYY-MM-DD]` |

## Tier definitions

- **Must stay frontier:** `[Define the evidence and minimum quality bar for this project.]`
- **Good enough is fine:** `[Define acceptable quality, error rate, latency, and review requirements.]`
- **Cheapest that works:** `[Define the minimum task success rate and when a human fallback is required.]`

## Judgment notes

For each assignment, record why the model meets the task-specific bar, not only its general benchmark rank.

1. **Evaluation method:** `[DATASET, SAMPLE SIZE, PROMPT VERSION, SCORING RULE, AND DATE]`
2. **Trade-offs:** `[QUALITY, LATENCY, CONTEXT WINDOW, TOOL USE, DATA RESIDENCY, AND COST]`
3. **Known gaps:** `[TASKS OR LANGUAGES NOT TESTED; MODEL VERSIONS NOT VERIFIED]`
4. **Review owner:** `[NAME OR HANDLE]`
5. **Next validation date:** `YYYY-MM-DD`

Do not infer production quality solely from model size, provider marketing, or a benchmark that does not match the workload.

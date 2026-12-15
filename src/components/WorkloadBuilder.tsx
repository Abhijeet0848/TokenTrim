"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { MAX_INTAKE_INPUT_CHARS } from "@/lib/abuse-protection";
import {
  getModelsByProvider,
  PROVIDERS,
  ProviderId,
  QUALITY_LABELS,
  QualityRequirement,
  TASK_TYPE_LABELS,
  TaskType,
} from "@/lib/models";
import { WorkloadLine } from "@/lib/schemas";

const STORAGE_KEY = "tokentrim_workload_v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "default-1",
    label: "Customer Support Bot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_500,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 60,
    batchablePct: 0,
  },
  {
    id: "default-2",
    label: "Nightly Ticket Tagging",
    provider: "anthropic",
    modelId: "claude-sonnet-5.5",
    requestsPerMonth: 200_000,
    avgInputTokens: 800,
    avgOutputTokens: 40,
    taskType: "classification",
    qualityRequirement: "cheapest",
    repeatedPrefixPct: 50,
    batchablePct: 100,
  },
];

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Coding copilot on Claude Opus with 15k requests/mo (~6k input, 800 output tokens, 70% shared repo rules) plus 100k RAG Q&A calls on Gemini Pro.",
];

export function WorkloadBuilder() {
  const router = useRouter();
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  const [plainEnglish, setPlainEnglish] = useState("");
  const [parsingAi, setParsingAi] = useState(false);
  const [intakeBanner, setIntakeBanner] = useState<{
    kind: "info" | "warning" | "success";
    text: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Persist form state across page reloads
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorkloadLine[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed);
        }
      }
    } catch {
      // Ignore malformed localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore quota errors
    }
  }, [lines, hydrated]);

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const updated = { ...line, ...patch };
        // If user manually edits a field, remove its "inferred" tag
        if (updated.inferredFields) {
          const editedKeys = Object.keys(patch);
          updated.inferredFields = updated.inferredFields.filter(
            (f) => !editedKeys.includes(f)
          );
        }
        return updated;
      })
    );
  }

  function handleProviderChange(index: number, provider: ProviderId) {
    const providerModels = getModelsByProvider(provider);
    updateLine(index, {
      provider,
      modelId: providerModels[0]?.id ?? "",
    });
  }

  function addLine() {
    if (lines.length >= 12) return;
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload Line ${prev.length + 1}`,
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 25_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 40,
        batchablePct: 0,
      },
    ]);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleAiParse(e: React.FormEvent) {
    e.preventDefault();
    if (!plainEnglish.trim()) return;
    setParsingAi(true);
    setIntakeBanner(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainEnglish }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        lines?: WorkloadLine[];
        notes?: string;
        error?: string;
        fallbackToManual?: boolean;
      };

      if (!res.ok || !data.ok || !data.lines) {
        setIntakeBanner({
          kind: "warning",
          text:
            data.error ||
            "AI intake is unavailable right now. Use the manual workload editor below.",
        });
        return;
      }

      setLines(data.lines);
      setIntakeBanner({
        kind: "success",
        text: `Extracted ${data.lines.length} workload ${
          data.lines.length === 1 ? "line" : "lines"
        }. Review and adjust any fields marked "Inferred" before calculating.`,
      });
    } catch {
      setIntakeBanner({
        kind: "warning",
        text: "Network error calling AI intake. Edit your workload manually below.",
      });
    } finally {
      setParsingAi(false);
    }
  }

  async function handleCalculate() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json()) as {
        reportPath?: string;
        error?: string;
        details?: string[];
      };
      if (!res.ok || !data.reportPath) {
        throw new Error(
          data.details?.[0] || data.error || "Could not generate report."
        );
      }
      router.push(data.reportPath);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to calculate report."
      );
      setSubmitting(false);
    }
  }

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Plain-English AI Intake */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Option 1 · Plain-English Intake
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Describe your LLM stack in plain English
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            AI extracts fields for review · Math is 100% deterministic
          </span>
        </div>

        <form onSubmit={handleAiParse} className="mt-4 space-y-3">
          <div>
            <label htmlFor="plain-english-input" className="sr-only">
              Describe your LLM workload
            </label>
            <textarea
              id="plain-english-input"
              rows={3}
              maxLength={MAX_INTAKE_INPUT_CHARS}
              value={plainEnglish}
              onChange={(e) => setPlainEnglish(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 p-3.5 text-base text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 sm:text-sm"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span>Try an example:</span>
                {EXAMPLE_PROMPTS.map((ex, i) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setPlainEnglish(ex)}
                    className="min-h-9 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:min-h-0 sm:px-2 sm:py-0.5"
                  >
                    Example {i + 1}
                  </button>
                ))}
              </div>
              <span className="font-mono tabular-nums">
                {plainEnglish.length}/{MAX_INTAKE_INPUT_CHARS}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <button
              type="submit"
              disabled={parsingAi || plainEnglish.trim().length < 10}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50 sm:w-auto sm:py-2"
            >
              <Sparkles className="h-4 w-4" />
              {parsingAi ? "Extracting fields..." : "Extract Workload Fields"}
            </button>
            <span className="text-center text-xs text-slate-500 sm:text-left">
              Prefer manual entry? Edit the lines directly below.
            </span>
          </div>
        </form>

        {intakeBanner && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
              intakeBanner.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{intakeBanner.text}</span>
          </div>
        )}
      </section>

      {/* Manual / Review Workload Builder */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Calculator className="h-3.5 w-3.5" />
              Option 2 · Workload Editor ({lines.length}{" "}
              {lines.length === 1 ? "line" : "lines"})
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Review or customize your workload lines
            </h2>
          </div>
          <button
            type="button"
            onClick={addLine}
            disabled={lines.length >= 12}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add Workload Line
          </button>
        </div>

        <div className="space-y-5 sm:space-y-6">
          {lines.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);

            return (
              <div
                key={line.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-5"
              >
                <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`label-${index}`}
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Workload Name
                    </label>
                    <input
                      id={`label-${index}`}
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(index, { label: e.target.value })}
                      className="mt-1 min-h-11 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900 outline-none focus:border-emerald-600 sm:min-h-0 sm:py-1.5 sm:text-sm"
                    />
                  </div>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      aria-label={`Remove ${line.label}`}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:self-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Line
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                  {/* Provider */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`provider-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Provider</span>
                      {isInferred(line, "provider") && <InferredBadge />}
                    </label>
                    <select
                      id={`provider-${index}`}
                      value={line.provider}
                      onChange={(e) =>
                        handleProviderChange(index, e.target.value as ProviderId)
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Model */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`model-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Current Model</span>
                      {isInferred(line, "modelId") && <InferredBadge />}
                    </label>
                    <select
                      id={`model-${index}`}
                      value={line.modelId}
                      onChange={(e) => updateLine(index, { modelId: e.target.value })}
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPer1M}/${m.outputPer1M})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Task Type */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`task-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Task Type</span>
                      {isInferred(line, "taskType") && <InferredBadge />}
                    </label>
                    <select
                      id={`task-${index}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(index, { taskType: e.target.value as TaskType })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {Object.entries(TASK_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quality Requirement */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`quality-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Quality Bar</span>
                      {isInferred(line, "qualityRequirement") && <InferredBadge />}
                    </label>
                    <select
                      id={`quality-${index}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(index, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {Object.entries(QUALITY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Requests / Month */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`reqs-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Requests / month</span>
                      {isInferred(line, "requestsPerMonth") && <InferredBadge />}
                    </label>
                    <input
                      id={`reqs-${index}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1_000_000_000}
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(index, {
                          requestsPerMonth: Math.max(1, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  {/* Avg Input Tokens */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`in-tokens-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Avg Input Tokens / req</span>
                      {isInferred(line, "avgInputTokens") && <InferredBadge />}
                    </label>
                    <input
                      id={`in-tokens-${index}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={2_000_000}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(index, {
                          avgInputTokens: Math.max(1, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  {/* Avg Output Tokens */}
                  <div className="min-w-0">
                    <label
                      htmlFor={`out-tokens-${index}`}
                      className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                    >
                      <span>Avg Output Tokens / req</span>
                      {isInferred(line, "avgOutputTokens") && <InferredBadge />}
                    </label>
                    <input
                      id={`out-tokens-${index}`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={500_000}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(index, {
                          avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  {/* Prefix & Batch Inputs */}
                  <div className="grid min-w-0 grid-cols-1 gap-3 min-[380px]:grid-cols-2 min-[380px]:gap-2">
                    <div className="min-w-0">
                      <label
                        htmlFor={`prefix-${index}`}
                        className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                      >
                        <span>Prefix %</span>
                        {isInferred(line, "repeatedPrefixPct") && <InferredBadge />}
                      </label>
                      <input
                        id={`prefix-${index}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100}
                        value={line.repeatedPrefixPct}
                        onChange={(e) =>
                          updateLine(index, {
                            repeatedPrefixPct: Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <label
                        htmlFor={`batch-${index}`}
                        className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                      >
                        <span>24h Batch %</span>
                        {isInferred(line, "batchablePct") && <InferredBadge />}
                      </label>
                      <input
                        id={`batch-${index}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100}
                        value={line.batchablePct}
                        onChange={(e) =>
                          updateLine(index, {
                            batchablePct: Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            {submitError}
          </div>
        )}

        <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            No login required · Your form state auto-saves in your browser · Generates a shareable URL
          </p>
          <button
            type="button"
            onClick={handleCalculate}
            disabled={submitting}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 sm:w-auto sm:text-sm"
          >
            {submitting ? "Generating Report..." : "See My Cost Breakdown"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}

function InferredBadge() {
  return (
    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
      Inferred
    </span>
  );
}

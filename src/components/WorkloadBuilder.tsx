"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Plus, Sparkles, Trash2 } from "lucide-react";
import { MAX_INTAKE_INPUT_CHARS } from "@/lib/intake-constants";
import { formatInrExact } from "@/lib/currency";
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
    label: "Support Chat Assistant",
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

const EXAMPLE_PROMPT =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function WorkloadBuilder() {
  const router = useRouter();
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  const [plainEnglish, setPlainEnglish] = useState("");
  const [parsingAi, setParsingAi] = useState(false);
  const [intakeBanner, setIntakeBanner] = useState<{
    kind: "warning" | "success";
    text: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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
        label: `Workload ${prev.length + 1}`,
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
      let data: { ok?: boolean; lines?: WorkloadLine[]; error?: string };
      try {
        data = (await res.json()) as typeof data;
      } catch {
        setIntakeBanner({
          kind: "warning",
          text: `AI intake failed (${res.status}). Set GEMINI_API_KEY, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY on Vercel, then redeploy.`,
        });
        return;
      }

      if (!res.ok || !data.ok || !data.lines) {
        setIntakeBanner({
          kind: "warning",
          text:
            data.error ||
            "AI intake is unavailable. Use the workload form below.",
        });
        return;
      }

      setLines(data.lines);
      setIntakeBanner({
        kind: "success",
        text: `Extracted ${data.lines.length} workload ${
          data.lines.length === 1 ? "line" : "lines"
        }. Review any fields marked "Inferred" below before calculating.`,
      });
    } catch {
      setIntakeBanner({
        kind: "warning",
        text: "Could not reach AI intake. Edit your workload manually below.",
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
    <div className="space-y-6">
      {/* 1. Plain-English Intake */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Describe your workload (optional AI intake)
          </h2>
          <button
            type="button"
            onClick={() => setPlainEnglish(EXAMPLE_PROMPT)}
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            Fill example
          </button>
        </div>

        <form onSubmit={handleAiParse} className="mt-2.5 space-y-2.5">
          <label htmlFor="plain-english-input" className="sr-only">
            Describe your LLM workload in plain English
          </label>
          <textarea
            id="plain-english-input"
            rows={4}
            maxLength={MAX_INTAKE_INPUT_CHARS}
            value={plainEnglish}
            onChange={(e) => setPlainEnglish(e.target.value)}
            placeholder='e.g. "Support bot on GPT-4-class models, 40k chats/mo, long system prompt, plus a nightly job tagging 200k tickets."'
            className="min-h-24 w-full rounded-lg border border-slate-300 p-3 text-base leading-relaxed text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:min-h-20 sm:text-sm"
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={parsingAi || plainEnglish.trim().length < 10}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50 sm:min-h-0 sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              {parsingAi ? "Extracting..." : "Extract Fields"}
            </button>
            <span className="text-right font-mono text-xs text-slate-400 tabular-nums">
              {plainEnglish.length}/{MAX_INTAKE_INPUT_CHARS}
            </span>
          </div>
        </form>

        {intakeBanner && (
          <div
            role="status"
            className={`mt-3 flex items-start gap-2 rounded-lg border p-3 text-sm ${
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

      {/* 2. Workload Lines */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Workload Lines ({lines.length})
          </h2>
          <button
            type="button"
            onClick={addLine}
            disabled={lines.length >= 12}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 sm:min-h-0 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add Line
          </button>
        </div>

        <div className="space-y-4">
          {lines.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);

            return (
              <div
                key={line.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4"
              >
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`label-${index}`} className="sr-only">
                      Workload line name
                    </label>
                    <input
                      id={`label-${index}`}
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(index, { label: e.target.value })}
                      className="min-h-10 w-full max-w-sm rounded-md border border-slate-300 bg-white px-3 py-1.5 text-base font-semibold text-slate-900 outline-none focus:border-emerald-600 sm:min-h-0 sm:text-sm"
                    />
                  </div>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      aria-label={`Remove ${line.label}`}
                      className="inline-flex min-h-10 items-center gap-1 self-start rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 sm:min-h-0 sm:self-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="min-w-0">
                    <label
                      htmlFor={`provider-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`model-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                    >
                      <span>Model (in / out per 1M)</span>
                      {isInferred(line, "modelId") && <InferredBadge />}
                    </label>
                    <select
                      id={`model-${index}`}
                      value={line.modelId}
                      onChange={(e) => updateLine(index, { modelId: e.target.value })}
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({formatInrExact(m.inputPer1M).replace(/\.00$/, "")}/{formatInrExact(m.outputPer1M).replace(/\.00$/, "")})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`task-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {Object.entries(TASK_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`quality-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                    >
                      <span>Quality</span>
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:min-h-0 sm:text-sm"
                    >
                      {Object.entries(QUALITY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`reqs-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`in-tokens-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                    >
                      <span>Avg Input Tokens</span>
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`out-tokens-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                    >
                      <span>Avg Output Tokens</span>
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`prefix-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                    >
                      <span>Repeated Prefix %</span>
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={`batch-${index}`}
                      className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-slate-700"
                    >
                      <span>24h Batchable %</span>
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
                      className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-base text-slate-900 tabular-nums sm:min-h-0 sm:text-sm"
                    />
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

        <div className="mt-5 flex flex-col items-stretch justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center">
          <span className="text-xs text-slate-500">
            Auto-saved locally · Email asked only after results
          </span>
          <button
            type="button"
            onClick={handleCalculate}
            disabled={submitting}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-2.5 text-base font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 sm:min-h-0 sm:text-sm"
          >
            {submitting ? "Calculating..." : "Calculate Savings"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}

function InferredBadge() {
  return (
    <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
      Inferred
    </span>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  Copy,
  Layers,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { CostReportSummary } from "@/lib/cost-engine";
import { QUALITY_LABELS, TASK_TYPE_LABELS } from "@/lib/models";
import { LeverChart } from "./LeverChart";

interface ResultsViewProps {
  reportId: string;
  summary: CostReportSummary;
  createdAt: string;
}

function money(val: number): string {
  return `$${Math.round(val).toLocaleString("en-US")}`;
}

function exactMoney(val: number): string {
  return `$${val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ResultsView({ reportId, summary, createdAt }: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leadStatus, setLeadStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/r/${reportId}`
      : `/r/${reportId}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLeadStatus(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          email,
          companyName,
          role,
          monthlySpendBand,
          alertOnly: summary.tierClassification === "already_efficient",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        emailSent?: boolean;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not save report.");
      }
      setLeadStatus({
        type: "success",
        message: data.emailSent
          ? "Report saved and emailed to your inbox. Check your email for the permanent link."
          : "Report saved! Bookmark or copy the shareable link above anytime.",
      });
      setEmail("");
    } catch (err) {
      setLeadStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save lead.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const tweetText = encodeURIComponent(
    `Just ran our LLM stack through TokenTrim: we can cut our API bill from ${money(summary.currentMonthlySpend)}/mo to ${money(summary.optimisedMonthlySpend)}/mo (${money(summary.annualSelfServeSavings)}/yr saved).`
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:py-12">
      {/* Top Bar */}
      <header className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-slate-900"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white">
                TT
              </span>
              TokenTrim
            </Link>
            <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              Report #{reportId}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Generated {new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · Privacy-safe URL (email & company stripped)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 sm:min-h-0 sm:px-3.5"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied link" : "Copy URL"}
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 sm:min-h-0 sm:px-3.5"
          >
            Share on X
          </a>
          <Link
            href="/"
            className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-800 sm:col-span-1 sm:min-h-0"
          >
            Edit Workload
          </Link>
        </div>
      </header>

      {/* Headline Metrics */}
      <section aria-label="Headline savings summary" className="mb-6 grid grid-cols-1 gap-3.5 sm:mb-8 sm:gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Current Monthly Spend
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums sm:text-4xl">
            {money(summary.currentMonthlySpend)}
            <span className="text-base font-normal text-slate-500">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {money(summary.currentMonthlySpend * 12)}/yr at published list rates
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Optimised Monthly Spend
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums sm:text-4xl">
            {money(summary.optimisedMonthlySpend)}
            <span className="text-base font-normal text-slate-500">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Or <strong className="font-mono text-indigo-700">{money(summary.optimisedWithMeterlineSpend)}/mo</strong> with Meterline (-20%)
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Potential Annual Savings
            </span>
            <TrendingDown className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums sm:text-4xl">
            {money(summary.annualSelfServeSavings)}
            <span className="text-base font-normal text-emerald-700">/yr</span>
          </div>
          <div className="mt-2 text-xs font-medium text-emerald-800">
            {summary.savingsPct}% self-serve cut · {money(summary.annualTotalWithMeterlineSavings)}/yr with Meterline
          </div>
        </div>
      </section>

      {/* Tier-specific Callout */}
      {summary.tierClassification === "high_savings" && (
        <section className="mb-8 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-950 to-slate-900 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5" />
                High-Savings Workload ({money(summary.monthlyTotalWithMeterlineSavings)}/mo total opportunity)
              </div>
              <h2 className="mt-3 text-xl font-bold sm:text-2xl">
                Capture an extra {money(summary.leverBreakdown.meterline)}/mo with Meterline Committed Capacity & Routing
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                At your volume, a single routing gateway eliminates manual model switches, enforces prompt-cache affinity, and adds a flat 20% committed-capacity discount on top of your optimised spend.
              </p>
            </div>
            <a
              href="#save-report"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Book a Meterline Call
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      )}

      {summary.tierClassification === "already_efficient" && (
        <section className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="text-base font-bold text-amber-950">
                Your setup is already lean (under $50/mo in self-serve savings)
              </h2>
              <p className="mt-1 text-sm text-amber-900">
                We won&apos;t invent fake savings. Your current model choice and volume are already close to optimal. If you want, sign up below and we&apos;ll only email you when a provider drops prices for your exact stack.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Lever Contribution Chart */}
      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Savings by Optimization Lever
            </h2>
            <p className="text-sm text-slate-600">
              Applied sequentially so savings are never double-counted.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Layers className="h-3.5 w-3.5" />
            Deterministic calculation
          </span>
        </div>

        <LeverChart
          currentMonthlySpend={summary.currentMonthlySpend}
          optimisedMonthlySpend={summary.optimisedMonthlySpend}
          optimisedWithMeterlineSpend={summary.optimisedWithMeterlineSpend}
          leverBreakdown={summary.leverBreakdown}
        />

        <details className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <summary className="cursor-pointer font-semibold text-slate-900">
            How we prevent double-counting (order of operations)
          </summary>
          <ul className="mt-2.5 space-y-1.5 pl-1">
            {summary.orderExplanation.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </details>
      </section>

      {/* Per-Line Breakdown & Top 3 Model Options */}
      <section className="mb-10 space-y-6">
        <h2 className="text-xl font-bold text-slate-900">
          Per-Workload Breakdown ({summary.lines.length}{" "}
          {summary.lines.length === 1 ? "line" : "lines"})
        </h2>

        {summary.lines.map((item) => (
          <article
            key={item.line.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
          >
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">
                    {item.line.label}
                  </h3>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TASK_TYPE_LABELS[item.line.taskType]}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {QUALITY_LABELS[item.line.qualityRequirement]}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {item.line.requestsPerMonth.toLocaleString("en-US")} req/mo ·{" "}
                  {item.line.avgInputTokens.toLocaleString("en-US")} in /{" "}
                  {item.line.avgOutputTokens.toLocaleString("en-US")} out tokens ·{" "}
                  {item.line.repeatedPrefixPct}% repeated prefix ·{" "}
                  {item.line.batchablePct}% batchable
                </p>
              </div>

              <div className="shrink-0 text-left md:text-right">
                <div className="text-xs text-slate-500">
                  {item.currentModel.name} ({exactMoney(item.currentMonthlyCost)}/mo) →{" "}
                  <strong className="text-slate-900">{item.activeModel.name}</strong>
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  Save {exactMoney(item.totalSelfServeSavings)}/mo
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <div className="text-sm font-semibold text-slate-900">
                Recommended change: {item.recommendationSummary}
              </div>
              <p className="mt-1 text-sm text-slate-700">{item.reasonSentence}</p>
            </div>

            {/* Top 3 Model Options */}
            <div className="mt-5">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Top 3 Model Options for This Line
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {item.topOptions.map((opt, idx) => (
                  <div
                    key={opt.model.id}
                    className={`rounded-xl border p-4 ${
                      idx === 0
                        ? "border-emerald-300 bg-emerald-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {opt.model.name}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                        {opt.model.tierClass}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {opt.model.providerName}
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {exactMoney(opt.monthlyWithLeversCost)}/mo
                      </span>
                      <span className="text-xs font-medium text-emerald-700">
                        -{exactMoney(opt.savingsVsCurrent)}/mo
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      ${opt.model.inputPer1M}/${opt.model.outputPer1M} per 1M in/out
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                      {opt.tradeoffNote}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Lead Capture / Save Report / Price-Drop Alert */}
      <section
        id="save-report"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-8"
      >
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            {summary.tierClassification === "already_efficient" ? (
              <>
                <Bell className="h-3.5 w-3.5" />
                Price-Drop Alerts
              </>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" />
                Save & Email Your Report
              </>
            )}
          </div>
          <h2 className="mt-1.5 text-xl font-bold text-slate-900">
            {summary.tierClassification === "already_efficient"
              ? "Tell me when LLM prices drop for my stack"
              : summary.tierClassification === "high_savings"
              ? "Save this report & request a Meterline routing walkthrough"
              : "Email yourself this cost breakdown"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {summary.tierClassification === "already_efficient"
              ? "We re-check provider rate cards and notify you only if a drop unlocks meaningful savings."
              : "Get a permanent link in your inbox. Your email and company name stay private and never appear on the shareable URL."}
          </p>
        </div>

        <form onSubmit={handleLeadSubmit} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="lead-email" className="block text-sm font-medium text-slate-800">
              Work or personal email <span className="text-rose-600">*</span>
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="lead-company" className="block text-sm font-medium text-slate-800">
              Company name <span className="text-xs font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme AI"
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="lead-role" className="block text-sm font-medium text-slate-800">
              Role <span className="text-xs font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="CTO / Staff Engineer"
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="lead-spend" className="block text-sm font-medium text-slate-800">
              Current monthly LLM spend band <span className="text-xs font-normal text-slate-500">(optional)</span>
            </label>
            <select
              id="lead-spend"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:text-sm"
            >
              <option value="">Prefer not to say</option>
              <option value="<$100">Under $100 / mo</option>
              <option value="$100–$1k">$100 – $1,000 / mo</option>
              <option value="$1k–$10k">$1,000 – $10,000 / mo</option>
              <option value="$10k–$50k">$10,000 – $50,000 / mo</option>
              <option value="$50k+">$50,000+ / mo</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-11 w-full rounded-lg bg-slate-900 px-5 py-2.5 text-base font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 sm:text-sm"
            >
              {submitting
                ? "Saving..."
                : summary.tierClassification === "already_efficient"
                ? "Enable Price-Drop Alerts"
                : "Email Me This Report"}
            </button>
          </div>
        </form>

        {leadStatus && (
          <div
            role="status"
            className={`mt-4 rounded-lg px-4 py-3 text-sm ${
              leadStatus.type === "success"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            {leadStatus.message}
          </div>
        )}
      </section>
    </div>
  );
}

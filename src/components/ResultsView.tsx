"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { CostReportSummary } from "@/lib/costEngine";
import { formatInr, formatInrExact, USD_TO_INR } from "@/lib/currency";
import { QUALITY_LABELS, TASK_TYPE_LABELS } from "@/lib/models";
import { LeverChart } from "./LeverChart";

interface ResultsViewProps {
  reportId: string;
  summary: CostReportSummary;
  createdAt: string;
}

export function ResultsView({ reportId, summary, createdAt }: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState(`/r/${reportId}`);
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leadStatus, setLeadStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    setShareUrl(`${window.location.origin}/r/${reportId}`);
  }, [reportId]);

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
      const res = await fetch("/api/reports", {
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
      const responseText = await res.text();
      let data: {
        error?: string;
        emailSent?: boolean;
        reportUrl?: string;
      } = {};
      if (responseText) {
        try {
          data = JSON.parse(responseText) as typeof data;
        } catch {
          throw new Error(
            `The server returned an invalid response (HTTP ${res.status}). Please try again.`
          );
        }
      } else if (!res.ok) {
        throw new Error(
          `Could not save the report (HTTP ${res.status}). Please try again.`
        );
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not save report.");
      }
      setLeadStatus({
        type: "success",
        message: data.emailSent
          ? `Report emailed to you. Public link: ${data.reportUrl ?? shareUrl}`
          : `Report saved. Shareable link: ${data.reportUrl ?? shareUrl}`,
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
    `Checked our LLM bill with TokenTrim: ${formatInr(summary.currentMonthlySpend)}/mo → ${formatInr(summary.optimisedMonthlySpend)}/mo (${formatInr(summary.annualSelfServeSavings)}/yr saved).`
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="mb-7 flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-base font-bold text-slate-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white">
                TT
              </span>
              TokenTrim
            </Link>
            <span className="text-xs text-slate-500">
              Report #{reportId} ·{" "}
              {new Date(createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <a
            href={`https://twitter.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:min-h-0"
          >
            Share on X
          </a>
          <Link
            href="/"
            className="col-span-2 inline-flex min-h-10 items-center justify-center rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800 sm:col-span-1 sm:min-h-0"
          >
            Edit Workload
          </Link>
        </div>
      </header>

      {/* Headline Numbers */}
      <section className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-800">
          Optimization snapshot
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Your LLM spend, made clearer.
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sequential estimates for {summary.lines.length} workload{" "}
          {summary.lines.length === 1 ? "line" : "lines"}. Compare every model
          and savings lever below.
        </p>
      </section>
      <section aria-label="Headline savings" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.03] sm:p-5">
          <div className="text-xs font-medium text-slate-500">Current Monthly Spend</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl">
            {formatInr(summary.currentMonthlySpend)}
            <span className="text-sm font-normal text-slate-500">/mo</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Converted at ₹{USD_TO_INR}/$1
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 shadow-sm shadow-emerald-900/[0.03] sm:p-5">
          <div className="text-xs font-medium text-slate-500">Optimised Monthly Spend</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatInr(summary.optimisedMonthlySpend)}
            <span className="text-sm font-normal text-slate-500">/mo</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {formatInr(summary.optimisedWithMeterlineSpend)}/mo with Meterline (-20%)
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm shadow-emerald-900/[0.04] sm:p-5">
          <div className="text-xs font-semibold text-emerald-800">Annual Savings</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatInr(summary.annualSelfServeSavings)}
            <span className="text-sm font-normal text-emerald-700">/yr</span>
          </div>
          <div className="mt-1 text-xs text-emerald-800">
            {summary.savingsPct}% cut · {formatInr(summary.annualTotalWithMeterlineSavings)}/yr w/ Meterline
          </div>
        </div>
      </section>

      <section
        aria-label="Public report link"
        className="mb-6 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Shareable report
          </p>
          <a
            href={`/r/${reportId}`}
            className="mt-0.5 block truncate text-sm font-medium text-emerald-800 underline decoration-emerald-300 underline-offset-2"
          >
            {shareUrl}
          </a>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          {copied ? <Check aria-hidden="true" className="h-4 w-4 text-emerald-700" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </section>

      <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
        Illustrative estimate only: model prices, cache/batch terms, and the 20%
        committed-capacity discount are assumptions pending verification.
      </p>

      {/* Tier-based Callout */}
      {summary.tierClassification === "high_savings" && (
        <section className="mb-6 flex flex-col gap-3 rounded-xl bg-slate-900 p-4 text-white sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <div className="text-sm font-bold">
              High-savings workload ({formatInr(summary.monthlyTotalWithMeterlineSavings)}/mo total opportunity)
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Meterline committed capacity adds another {formatInr(summary.leverBreakdown.committedCapacity ?? summary.leverBreakdown.meterline ?? 0)}/mo (assumed flat 20% off optimised spend) via a single routing gateway.
            </p>
          </div>
          <a
            href="#save-report"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 sm:min-h-0"
          >
            Request a Meterline Call
          </a>
        </section>
      )}

      {summary.tierClassification === "already_efficient" && (
        <section className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Your setup is already efficient</strong> (under {formatInr(50)}/mo in self-serve savings). We won&apos;t invent savings—sign up below if you want price-drop alerts for your stack.
        </section>
      )}

      {/* Lever Contribution Chart */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.03] sm:p-6">
        <h2 className="mb-3 text-base font-bold text-slate-900">
          Savings by Lever (Sequential, No Double-Counting)
        </h2>
        <LeverChart
          currentMonthlySpend={summary.currentMonthlySpend}
          optimisedMonthlySpend={summary.optimisedMonthlySpend}
          leverBreakdown={summary.leverBreakdown}
        />
        <details className="mt-4 text-xs text-slate-600">
          <summary className="cursor-pointer font-medium text-slate-800">
            How lever order prevents double-counting
          </summary>
          <ul className="mt-2 space-y-1 pl-1">
            {summary.orderExplanation.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </details>
      </section>

      {/* Per-Line Breakdown & Top 3 Model Options */}
      <section className="mb-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Per-Line Breakdown
        </h2>

        {summary.lines.map((item) => (
          <article
            key={item.line.id}
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          >
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{item.line.label}</h3>
                <p className="text-xs text-slate-500">
                  {TASK_TYPE_LABELS[item.line.taskType]} · {QUALITY_LABELS[item.line.qualityRequirement]} ·{" "}
                  {item.line.requestsPerMonth.toLocaleString("en-US")} req/mo
                </p>
              </div>
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">
                  {item.currentModel.name} ({formatInrExact(item.currentMonthlyCost)}) →{" "}
                  <strong className="text-slate-900">{item.activeModel.name}</strong>
                </div>
                <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  Save {formatInrExact(item.totalSelfServeSavings)}/mo
                </div>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-700">
              <strong className="text-slate-900">{item.recommendationSummary}:</strong>{" "}
              {item.reasonSentence}
            </p>

            {/* Top 3 Model Options */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {item.topOptions.map((opt, idx) => (
                <div
                  key={opt.model.id}
                  className={`rounded-lg border p-3 ${
                    idx === 0
                      ? "border-emerald-300 bg-emerald-50/40"
                      : "border-slate-200 bg-slate-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {opt.model.name}
                    </span>
                    <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                      {opt.model.tierClass}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatInrExact(opt.monthlyWithLeversCost)}/mo{" "}
                    <span className="text-xs font-medium text-emerald-700">
                      (-{formatInrExact(opt.savingsVsCurrent)})
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{opt.tradeoffNote}</p>
                  <a
                    href={opt.model.pricingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex text-xs font-medium text-slate-600 underline underline-offset-2"
                  >
                    {opt.model.pricingStatus === "verified"
                      ? `Pricing source · checked ${opt.model.pricingCheckedDate}`
                      : opt.model.pricingStatus === "retired"
                        ? "Historical pricing · model retired"
                        : "Pricing source · verification needed"}
                  </a>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* Lead Capture */}
      <section
        id="save-report"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.03] sm:p-6"
      >
        <h2 className="text-base font-bold text-slate-900">
          {summary.tierClassification === "already_efficient"
            ? "Tell me when prices drop for my stack"
            : summary.tierClassification === "high_savings"
            ? "Save report & request a Meterline call"
            : "Save & email this report"}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Your email and company name stay private and are stripped from public report URLs.
        </p>

        <form onSubmit={handleLeadSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700">
              Email <span className="text-rose-600">*</span>
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-emerald-600 sm:min-h-0 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700">
              Company (optional)
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme AI"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-emerald-600 sm:min-h-0 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="lead-role" className="block text-xs font-medium text-slate-700">
              Role (optional)
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="CTO / Engineer"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900 outline-none focus:border-emerald-600 sm:min-h-0 sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="lead-spend" className="block text-xs font-medium text-slate-700">
              Monthly LLM spend (optional)
            </label>
            <select
              id="lead-spend"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-emerald-600 sm:min-h-0 sm:text-sm"
            >
              <option value="">Prefer not to say</option>
              <option value="<₹10k">Under ₹10,000 / mo</option>
              <option value="₹10k–₹1L">₹10,000 – ₹1,00,000 / mo</option>
              <option value="₹1L–₹10L">₹1,00,000 – ₹10,00,000 / mo</option>
              <option value="₹10L–₹50L">₹10,00,000 – ₹50,00,000 / mo</option>
              <option value="₹50L+">₹50,00,000+ / mo</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-11 w-full rounded-md bg-slate-900 px-4 py-2 text-base font-semibold text-white hover:bg-slate-800 disabled:opacity-60 sm:min-h-0 sm:text-sm"
            >
              {submitting
                ? "Saving..."
                : summary.tierClassification === "already_efficient"
                ? "Notify Me on Price Drops"
                : "Save & Email Report"}
            </button>
          </div>
        </form>

        {leadStatus && (
          <div
            role="status"
            className={`mt-3 rounded-md px-3.5 py-2.5 text-sm ${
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

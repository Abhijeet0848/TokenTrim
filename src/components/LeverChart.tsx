import { LeverBreakdown } from "@/lib/cost-engine";

interface LeverChartProps {
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  optimisedWithMeterlineSpend: number;
  leverBreakdown: LeverBreakdown;
}

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString("en-US")}`;
}

export function LeverChart({
  currentMonthlySpend,
  optimisedMonthlySpend,
  optimisedWithMeterlineSpend,
  leverBreakdown,
}: LeverChartProps) {
  const maxVal = Math.max(currentMonthlySpend, 1);

  const bars = [
    {
      label: "Current Monthly Spend",
      amount: currentMonthlySpend,
      color: "bg-slate-800",
      textClass: "text-slate-900",
      note: "Published list rates",
    },
    {
      label: "1. Model Downgrade",
      amount: leverBreakdown.downgrade,
      color: "bg-emerald-600",
      textClass: "text-emerald-700",
      note: "Cheapest model meeting quality tier",
    },
    {
      label: "2. Prompt Caching",
      amount: leverBreakdown.caching,
      color: "bg-teal-600",
      textClass: "text-teal-700",
      note: "Real-time shared prefix slice only",
    },
    {
      label: "3. Batch / Off-Peak",
      amount: leverBreakdown.batch,
      color: "bg-cyan-600",
      textClass: "text-cyan-700",
      note: "Async slice (no cache overlap)",
    },
    {
      label: "4. Complexity Routing",
      amount: leverBreakdown.routing,
      color: "bg-sky-600",
      textClass: "text-sky-700",
      note: "Easy queries routed to small model",
    },
    {
      label: "Self-Serve Optimised",
      amount: optimisedMonthlySpend,
      color: "bg-slate-500",
      textClass: "text-slate-800",
      note: "Remaining monthly bill",
    },
    {
      label: "5. Meterline (-20%)",
      amount: leverBreakdown.meterline,
      color: "bg-indigo-600",
      textClass: "text-indigo-700",
      note: "Committed capacity on optimised spend",
    },
    {
      label: "With Meterline",
      amount: optimisedWithMeterlineSpend,
      color: "bg-emerald-700",
      textClass: "text-emerald-900 font-bold",
      note: "Final projected monthly bill",
    },
  ];

  return (
    <div className="space-y-3" role="img" aria-label="Monthly LLM cost optimization lever breakdown">
      {bars.map((bar) => {
        const pct = Math.min(100, Math.max(bar.amount > 0 ? 2 : 0, (bar.amount / maxVal) * 100));
        const isSavingsLever =
          bar.label.startsWith("1.") ||
          bar.label.startsWith("2.") ||
          bar.label.startsWith("3.") ||
          bar.label.startsWith("4.") ||
          bar.label.startsWith("5.");

        return (
          <div
            key={bar.label}
            className="rounded-lg border border-slate-100 bg-slate-50/50 p-2.5 sm:grid sm:grid-cols-12 sm:items-center sm:gap-3 sm:border-0 sm:bg-transparent sm:p-0"
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-2 sm:col-span-4 sm:mb-0 sm:block">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900">{bar.label}</div>
                <div className="text-xs text-slate-500">{bar.note}</div>
              </div>
              <div className={`shrink-0 font-mono text-sm tabular-nums sm:hidden ${bar.textClass}`}>
                {isSavingsLever && bar.amount > 0 ? `-${formatUsd(bar.amount)}` : formatUsd(bar.amount)}
              </div>
            </div>
            <div className="sm:col-span-6">
              <div className="h-5 w-full overflow-hidden rounded-md bg-slate-200/70 sm:h-6 sm:bg-slate-100">
                <div
                  className={`h-full rounded-md transition-all duration-300 ${bar.color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <div className={`hidden text-right font-mono text-sm tabular-nums sm:col-span-2 sm:block ${bar.textClass}`}>
              {isSavingsLever && bar.amount > 0 ? `-${formatUsd(bar.amount)}` : formatUsd(bar.amount)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

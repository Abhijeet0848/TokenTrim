import { LeverBreakdown } from "@/lib/cost-engine";

interface LeverChartProps {
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  leverBreakdown: LeverBreakdown;
}

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString("en-US")}`;
}

export function LeverChart({
  currentMonthlySpend,
  optimisedMonthlySpend,
  leverBreakdown,
}: LeverChartProps) {
  const maxVal = Math.max(currentMonthlySpend, 1);

  const bars = [
    {
      label: "Current Spend",
      amount: currentMonthlySpend,
      color: "bg-slate-800",
      textClass: "text-slate-900",
      isSavings: false,
    },
    {
      label: "1. Model Downgrade",
      amount: leverBreakdown.downgrade,
      color: "bg-emerald-600",
      textClass: "text-emerald-700",
      isSavings: true,
    },
    {
      label: "2. Prompt Caching",
      amount: leverBreakdown.caching,
      color: "bg-teal-600",
      textClass: "text-teal-700",
      isSavings: true,
    },
    {
      label: "3. Batch / Off-Peak",
      amount: leverBreakdown.batch,
      color: "bg-cyan-600",
      textClass: "text-cyan-700",
      isSavings: true,
    },
    {
      label: "4. Routing",
      amount: leverBreakdown.routing,
      color: "bg-sky-600",
      textClass: "text-sky-700",
      isSavings: true,
    },
    {
      label: "Optimised Spend",
      amount: optimisedMonthlySpend,
      color: "bg-slate-500",
      textClass: "text-slate-900 font-semibold",
      isSavings: false,
    },
    {
      label: "5. Meterline (-20%)",
      amount: leverBreakdown.meterline,
      color: "bg-indigo-600",
      textClass: "text-indigo-700",
      isSavings: true,
    },
  ];

  return (
    <div className="space-y-2.5" role="img" aria-label="Savings by optimization lever">
      {bars.map((bar) => {
        const pct = Math.min(100, Math.max(bar.amount > 0 ? 2 : 0, (bar.amount / maxVal) * 100));

        return (
          <div
            key={bar.label}
            className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:items-center sm:gap-3"
          >
            <div className="flex items-baseline justify-between gap-2 sm:col-span-4 sm:block">
              <span className="text-sm font-medium text-slate-800">{bar.label}</span>
              <span className={`font-mono text-sm tabular-nums sm:hidden ${bar.textClass}`}>
                {bar.isSavings && bar.amount > 0 ? `-${formatUsd(bar.amount)}` : formatUsd(bar.amount)}
              </span>
            </div>
            <div className="sm:col-span-6">
              <div className="h-5 w-full overflow-hidden rounded bg-slate-100">
                <div
                  className={`h-full rounded ${bar.color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <div className={`hidden text-right font-mono text-sm tabular-nums sm:col-span-2 sm:block ${bar.textClass}`}>
              {bar.isSavings && bar.amount > 0 ? `-${formatUsd(bar.amount)}` : formatUsd(bar.amount)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

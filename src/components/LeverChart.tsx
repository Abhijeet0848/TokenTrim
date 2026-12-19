import { LeverBreakdown } from "@/lib/cost-engine";
import { formatInr } from "@/lib/currency";

interface LeverChartProps {
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  leverBreakdown: LeverBreakdown;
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
      label: "5. Meterline (-20%, assumed)",
      amount: leverBreakdown.committedCapacity ?? leverBreakdown.meterline ?? 0,
      color: "bg-indigo-600",
      textClass: "text-indigo-700",
      isSavings: true,
    },
  ];

  return (
    <div className="space-y-3" role="list" aria-label="Monthly spend and savings by lever">
      {bars.map((bar) => {
        const pct = Math.min(100, Math.max(bar.amount > 0 ? 2 : 0, (bar.amount / maxVal) * 100));

        return (
          <div
            key={bar.label}
            role="listitem"
            className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-3"
          >
            <div className="flex items-baseline justify-between gap-2 sm:col-span-4">
              <span className="text-xs font-medium text-slate-700 sm:text-sm">{bar.label}</span>
              <span className={`font-mono text-xs tabular-nums ${bar.textClass}`}>
                {bar.isSavings && bar.amount > 0 ? `−${formatInr(bar.amount)}` : formatInr(bar.amount)}
              </span>
            </div>
            <div className="sm:col-span-6">
              <div
                role="progressbar"
                aria-label={`${bar.label}, relative to current monthly spend`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(pct)}
                className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  aria-hidden="true"
                  className={`h-full rounded-full transition-[width] duration-500 ${bar.color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <span className="hidden text-right text-[11px] text-slate-400 sm:col-span-2 sm:block">
              {Math.round(pct)}% of current
            </span>
          </div>
        );
      })}
    </div>
  );
}

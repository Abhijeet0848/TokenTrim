import { ArrowDown, Check, CircleDollarSign, LockKeyhole, Sparkles } from "lucide-react";
import Link from "next/link";
import { WorkloadBuilder } from "@/components/WorkloadBuilder";
import { PROVIDERS } from "@/data/models";

const steps = [
  "Describe your workload",
  "Review assumptions",
  "Compare savings",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f7f9f8] text-slate-950">
      <header className="border-b border-slate-200/80 bg-white/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="TokenTrim home">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold tracking-tight text-white shadow-sm shadow-emerald-900/15">
              TT
            </span>
            <span className="text-[15px] font-bold tracking-tight text-slate-950">
              TokenTrim
              <span className="ml-1.5 font-medium text-slate-400">by Meterline</span>
            </span>
          </Link>
          <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:flex">
            <LockKeyhole aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
            No account required
          </div>
          <span className="text-xs font-medium text-slate-500 sm:hidden">
            Free · No login
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-14 pt-7 sm:px-6 sm:pt-12">
        <section className="relative mb-7 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.03]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-emerald-100/70 blur-3xl"
          />
          <div className="relative grid gap-7 p-5 sm:p-8 lg:grid-cols-[1.4fr_0.8fr] lg:items-center lg:gap-10 lg:p-10">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-800">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                LLM spend optimizer
              </div>
              <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.04em] text-slate-950 sm:text-5xl">
                Make every model token{" "}
                <span className="text-emerald-700">work harder.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                See what your LLM workload costs today—and what it could cost
                with smarter model choices, caching, batching, and routing.
                Deterministic estimates, no login, no obligation.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Check aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                  Runs in seconds
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                  Workload saved locally
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                  Review every assumption
                </span>
              </div>
            </div>

            <aside className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CircleDollarSign aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                From usage to a clear plan
              </div>
              <ol className="mt-4 space-y-3">
                {steps.map((step, index) => (
                  <li key={step} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white font-mono text-xs font-semibold text-emerald-800">
                      0{index + 1}
                    </span>
                    <span className="text-sm text-slate-700">{step}</span>
                    {index < steps.length - 1 && (
                      <ArrowDown
                        aria-hidden="true"
                        className="ml-auto h-3.5 w-3.5 text-slate-300"
                      />
                    )}
                  </li>
                ))}
              </ol>
              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Compare models across
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PROVIDERS.map((provider) => (
                    <span
                      key={provider.id}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600"
                    >
                      {provider.name}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </section>

        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950 sm:text-sm">
          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
          <p>
            Model list prices and published discounts were checked against linked
            provider sources on December 20, 2026. DeepSeek retired the R1 API
            alias, so it remains only for legacy saved reports and is excluded
            from new recommendations. Cache-storage, routing, and committed
            capacity estimates use the assumptions stated in the report.
          </p>
        </div>

        <WorkloadBuilder />
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="font-medium text-slate-700">TokenTrim by Meterline</span>
          <span>Free to use · Estimates, not quotes · No login required</span>
        </div>
      </footer>
    </div>
  );
}

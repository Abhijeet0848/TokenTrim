import { WorkloadBuilder } from "@/components/WorkloadBuilder";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white">
              TT
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              TokenTrim
            </span>
            <span className="text-xs text-slate-500">by Meterline</span>
          </div>
          <span className="text-xs text-slate-500">No login required</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <section className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Stop paying frontier prices for routine LLM calls.
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Describe your workload in plain English or fill in the lines below to see your exact savings across model downgrades, prompt caching, batch pricing, and routing.
          </p>
        </section>

        <WorkloadBuilder />
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        TokenTrim by Meterline · Pricing verified Dec 2026
      </footer>
    </div>
  );
}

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

        <section
          aria-label="Illustrative social proof"
          className="mt-10 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Illustrative examples — not customer testimonials
          </h2>
          <div className="mt-4 grid gap-4 text-sm text-slate-700 sm:grid-cols-3">
            <blockquote>
              “We were sending 200k nightly ticket tags to a flagship model.
              Switching to batch + economy tier cut our bill by 84% in one
              sprint.”
              <footer className="mt-2 text-xs text-slate-500">
                Mock example · VP Engineering
              </footer>
            </blockquote>
            <blockquote>
              “Seeing caching and batch separated cleanly convinced our CFO the
              numbers were real, not marketing fluff.”
              <footer className="mt-2 text-xs text-slate-500">
                Mock example · Founding Engineer
              </footer>
            </blockquote>
            <blockquote>
              “Took 45 seconds to paste our stack and share the report URL in
              Slack before our infra review.”
              <footer className="mt-2 text-xs text-slate-500">
                Mock example · AI Product Lead
              </footer>
            </blockquote>
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        TokenTrim by Meterline · Pricing verified Dec 2026
      </footer>
    </div>
  );
}

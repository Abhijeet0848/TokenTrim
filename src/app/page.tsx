import { WorkloadBuilder } from "@/components/WorkloadBuilder";
import { PROVIDERS } from "@/lib/models";
import { CheckCircle2, Lock, Shield, Zap } from "lucide-react";

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Your workload form auto-saves locally in your browser. When you generate a report, only anonymous model choices, token volumes, and calculated savings are saved to create your shareable URL. If you optionally enter your email or company name afterward, it is stored privately and never shown on public report links.",
  },
  {
    q: "How accurate is this?",
    a: "Every per-token, cache-hit, and batch rate is pulled directly from official provider pricing pages (checked Dec 2026). Savings are calculated sequentially—downgrade, then real-time caching, then async batching, then complexity routing—so levers never double-count. Your actual token variance may shift results by ~5–10%.",
  },
  {
    q: "Where do you use AI vs. deterministic code?",
    a: "An LLM (Gemini) is used strictly as an optional parser to turn plain-English workload descriptions into editable structured fields. All pricing lookups, model tier filtering, and savings math are 100% deterministic TypeScript.",
  },
  {
    q: "What if I want to stay on frontier quality?",
    a: "Select 'Must stay frontier' on any workload line. TokenTrim will never recommend an economy model for that line—instead, it checks cheaper frontier models, prompt caching, batch pricing, and Meterline committed capacity.",
  },
  {
    q: "What is Meterline?",
    a: "Meterline is a fictional committed-capacity and LLM routing gateway created for this assignment. For high-savings workloads ($1,000+/mo), we model Meterline's flat 20% committed discount on top of your already-optimised spend.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              TT
            </span>
            <span className="truncate text-lg font-bold tracking-tight text-slate-900">
              TokenTrim
            </span>
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 sm:inline-block">
              by Meterline
            </span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-4 text-sm font-medium text-slate-600">
            <a href="#calculator" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900">
              Calculator
            </a>
            <a href="#faq" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900">
              FAQ
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:py-14">
        {/* Hero */}
        <section className="mb-8 max-w-3xl sm:mb-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <Zap className="h-3.5 w-3.5 shrink-0" />
            Free LLM API Cost Audit · No Login Required
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Stop paying frontier prices for routine LLM calls.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 sm:mt-4 sm:text-lg">
            Describe your LLM workload in plain English or enter your monthly volumes. Get a deterministic, zero-double-counting savings breakdown in 30 seconds.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2 text-xs font-medium text-slate-600 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              18 models across 6 providers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-4 w-4 shrink-0 text-emerald-600" />
              Benchmark-backed quality tiers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 shrink-0 text-emerald-600" />
              Email asked only after results
            </span>
          </div>
        </section>

        {/* Provider Strip */}
        <section aria-label="Supported LLM providers" className="mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="w-full text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:mr-1 sm:w-auto sm:text-xs">
              Live Dec 2026 Rate Cards:
            </span>
            {PROVIDERS.map((p) => (
              <span
                key={p.id}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {p.name}
              </span>
            ))}
          </div>
        </section>

        {/* Main Interactive Tool */}
        <div id="calculator">
          <WorkloadBuilder />
        </div>

        {/* Social Proof (explicitly labeled as mocked) */}
        <section
          aria-label="Example customer outcomes"
          className="mt-10 rounded-2xl border border-slate-200 bg-white p-4 sm:mt-12 sm:p-6"
        >
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 sm:text-sm">
              Example Teams Using TokenTrim
            </h2>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
              Illustrative mocked examples
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <blockquote className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              &ldquo;We were sending 200k nightly ticket tags to a flagship model. Switching to batch + economy tier cut our bill by 84% in one sprint.&rdquo;
              <footer className="mt-2 text-xs font-semibold text-slate-900">
                — Priya N., VP Engineering (Mocked)
              </footer>
            </blockquote>
            <blockquote className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              &ldquo;Seeing caching and batch separated cleanly convinced our CFO the numbers were real, not marketing fluff.&rdquo;
              <footer className="mt-2 text-xs font-semibold text-slate-900">
                — Daniel K., Founding Engineer (Mocked)
              </footer>
            </blockquote>
            <blockquote className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              &ldquo;Took 45 seconds to paste our stack and share the report URL in Slack before our infra review.&rdquo;
              <footer className="mt-2 text-xs font-semibold text-slate-900">
                — Samira R., AI Product Lead (Mocked)
              </footer>
            </blockquote>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mt-12">
          <h2 className="text-xl font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-14 border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        TokenTrim by Meterline (fictional company created for Round 1 assignment) · All pricing verified against official provider docs.
      </footer>
    </div>
  );
}

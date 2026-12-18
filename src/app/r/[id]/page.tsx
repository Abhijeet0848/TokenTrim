import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import { formatInr } from "@/lib/currency";
import { getPublicReportById } from "@/lib/storage";

export const runtime = "nodejs";
export const revalidate = 3600;

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    return {
      title: "Report Not Found — TokenTrim",
    };
  }

  const monthlySavings = formatInr(report.summary.monthlySelfServeSavings);
  const annualSavings = formatInr(report.summary.annualSelfServeSavings);
  const currentSpend = formatInr(report.summary.currentMonthlySpend);
  const optimisedSpend = formatInr(report.summary.optimisedMonthlySpend);

  const title = `Save ${monthlySavings}/mo (${annualSavings}/yr) on LLM APIs — TokenTrim Report`;
  const description = `Current spend: ${currentSpend}/mo → Optimised: ${optimisedSpend}/mo (${report.summary.savingsPct}% reduction) across ${report.summary.lines.length} workload line(s).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/r/${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ReportPage({ params }: ReportPageProps) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <ResultsView
        reportId={report.id}
        summary={report.summary}
        createdAt={report.createdAt}
      />
    </main>
  );
}

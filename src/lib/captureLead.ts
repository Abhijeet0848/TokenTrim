import { sendReportEmail } from "./email";
import { LeadCaptureInput } from "./schemas";
import { getPublicReportById, saveLead } from "./storage";

export async function captureLeadForReport(
  input: LeadCaptureInput,
  origin: string
) {
  const report = await getPublicReportById(input.reportId);
  if (!report) return null;

  const saved = await saveLead({
    input,
    estimatedMonthlySavings: report.summary.monthlyTotalWithMeterlineSavings,
    estimatedAnnualSavings: report.summary.annualTotalWithMeterlineSavings,
  });
  const reportUrl = `${origin.replace(/\/$/, "")}/r/${report.id}`;
  const emailResult = await sendReportEmail({
    to: input.email,
    reportUrl,
    monthlySavings: report.summary.monthlyTotalWithMeterlineSavings,
    annualSavings: report.summary.annualTotalWithMeterlineSavings,
    alertOnly: input.alertOnly,
  });

  return {
    leadId: saved.id,
    storageMode: saved.storageMode,
    emailSent: emailResult.sent,
    emailMode: emailResult.mode,
    reportUrl,
  };
}

import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/abuse-protection";
import { sendReportEmail } from "@/lib/email";
import { leadCaptureSchema } from "@/lib/schemas";
import { getPublicReportById, saveLead } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  // Strict per-IP rate limit on lead capture & email sending
  const rate = checkRateLimit("leads", ip, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please try again in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = leadCaptureSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid lead submission",
      },
      { status: 400 }
    );
  }

  const report = await getPublicReportById(parsed.data.reportId);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  const saved = await saveLead({
    input: parsed.data,
    estimatedMonthlySavings: report.summary.monthlyTotalWithMeterlineSavings,
    estimatedAnnualSavings: report.summary.annualTotalWithMeterlineSavings,
  });

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    req.nextUrl.origin;
  const reportUrl = `${origin}/r/${report.id}`;

  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    monthlySavings: report.summary.monthlyTotalWithMeterlineSavings,
    annualSavings: report.summary.annualTotalWithMeterlineSavings,
    alertOnly: parsed.data.alertOnly,
  });

  return NextResponse.json({
    ok: true,
    leadId: saved.id,
    storageMode: saved.storageMode,
    emailSent: emailResult.sent,
    emailMode: emailResult.mode,
    reportUrl,
  });
}

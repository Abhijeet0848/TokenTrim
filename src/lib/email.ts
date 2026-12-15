import { Resend } from "resend";

export interface SendReportEmailParams {
  to: string;
  reportUrl: string;
  monthlySavings: number;
  annualSavings: number;
  alertOnly: boolean;
}

export async function sendReportEmail(
  params: SendReportEmailParams
): Promise<{ sent: boolean; mode: "resend" | "skipped"; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "TokenTrim <onboarding@resend.dev>";

  if (!apiKey) {
    return {
      sent: false,
      mode: "skipped",
      reason: "RESEND_API_KEY not configured",
    };
  }

  const resend = new Resend(apiKey);
  const formattedMonthly = `$${Math.round(params.monthlySavings).toLocaleString("en-US")}`;
  const formattedAnnual = `$${Math.round(params.annualSavings).toLocaleString("en-US")}`;

  const subject = params.alertOnly
    ? "Price-drop alerts enabled for your TokenTrim stack"
    : `Your TokenTrim LLM Cost Report — Save ${formattedMonthly}/mo (${formattedAnnual}/yr)`;

  const meterlineBlock =
    params.monthlySavings >= 1000
      ? `<p style="margin:16px 0;padding:12px 16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;color:#14532d;">
          <strong>High-savings workload detected:</strong> Meterline committed capacity can unlock an additional 20% off your optimised spend. Reply to this email to book a 15-minute routing & capacity review.
        </p>`
      : "";

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;line-height:1.5;">
      <h2 style="margin-bottom:8px;">TokenTrim by Meterline</h2>
      <p style="color:#475569;margin-top:0;">Here is the permanent link to your LLM cost optimization report.</p>
      <div style="padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:16px 0;">
        <div style="font-size:13px;color:#64748b;text-transform:uppercase;letter-spacing:0.04em;">Estimated Savings</div>
        <div style="font-size:28px;font-weight:700;color:#059669;">${formattedMonthly}/mo <span style="font-size:16px;font-weight:500;color:#475569;">(${formattedAnnual}/yr)</span></div>
      </div>
      ${meterlineBlock}
      <p>
        <a href="${params.reportUrl}" style="display:inline-block;padding:12px 20px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">
          View & Share Your Report
        </a>
      </p>
      <p style="font-size:12px;color:#64748b;margin-top:24px;">
        Note: Shared report URLs never expose your email address or company name.
      </p>
    </div>
  `;

  try {
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
    });
    if (error) {
      return { sent: false, mode: "resend", reason: error.message };
    }
    return { sent: true, mode: "resend" };
  } catch (err) {
    return {
      sent: false,
      mode: "resend",
      reason: err instanceof Error ? err.message : "Email send failed",
    };
  }
}

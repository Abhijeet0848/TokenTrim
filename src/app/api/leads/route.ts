import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit, getClientIp } from "@/lib/rateLimit";
import { captureLeadForReport } from "@/lib/captureLead";
import { leadCaptureSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 15;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.RESEND_API_KEY?.trim() ||
      !process.env.RESEND_FROM_EMAIL?.trim())
  ) {
    return NextResponse.json(
      { error: "Report email is not configured. Please try again later." },
      { status: 503 }
    );
  }

  // Strict per-IP rate limit on lead capture & email sending
  const rate = await enforceRateLimit("leads", ip, 5, 15 * 60 * 1000);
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

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    req.nextUrl.origin;
  const result = await captureLeadForReport(parsed.data, origin);
  if (!result) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    ...result,
  });
}

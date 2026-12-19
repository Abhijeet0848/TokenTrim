import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit, getClientIp } from "@/lib/rateLimit";
import { calculateWorkloadReport } from "@/lib/costEngine";
import { getModelById } from "@/data/models";
import { captureLeadForReport } from "@/lib/captureLead";
import { leadCaptureSchema, workloadInputArraySchema } from "@/lib/schemas";
import { savePublicReport } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const requestBody = body as Record<string, unknown>;

  if (typeof requestBody.reportId === "string") {
    const rate = await enforceRateLimit("leads", ip, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please try again in ${rate.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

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

    const parsedLead = leadCaptureSchema.safeParse(requestBody);
    if (!parsedLead.success) {
      return NextResponse.json(
        {
          error:
            parsedLead.error.issues[0]?.message || "Invalid lead submission",
        },
        { status: 400 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      req.nextUrl.origin;
    const result = await captureLeadForReport(parsedLead.data, origin);
    if (!result) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...result });
  }

  const rate = await enforceRateLimit("reports", ip, 25, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before creating another report." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const parsed = workloadInputArraySchema.safeParse(requestBody.lines);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid workload fields",
        details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      },
      { status: 400 }
    );
  }

  const invalidModel = parsed.data.find((line) => {
    const model = getModelById(line.modelId);
    return !model || model.provider !== line.provider;
  });
  if (invalidModel) {
    return NextResponse.json(
      { error: `Unknown model "${invalidModel.modelId}" for provider "${invalidModel.provider}".` },
      { status: 400 }
    );
  }

  const summary = calculateWorkloadReport(parsed.data);
  const stored = await savePublicReport(parsed.data, summary);

  return NextResponse.json({
    reportId: stored.id,
    reportPath: `/r/${stored.id}`,
    summary,
  });
}

import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit, getClientIp } from "@/lib/abuse-protection";
import { calculateWorkloadReport } from "@/lib/cost-engine";
import { workloadInputArraySchema } from "@/lib/schemas";
import { savePublicReport } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 15;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rate = await enforceRateLimit("reports", ip, 25, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before creating another report." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: { lines?: unknown };
  try {
    body = (await req.json()) as { lines?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = workloadInputArraySchema.safeParse(body.lines);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid workload fields",
        details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      },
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

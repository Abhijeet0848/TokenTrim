import { ImageResponse } from "next/og";
import { formatInrAscii } from "@/lib/currency";
import { getPublicReportById } from "@/lib/storage";

export const runtime = "nodejs";
export const revalidate = 3600;

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  const monthlySavings = report
    ? formatInrAscii(report.summary.monthlySelfServeSavings)
    : "Rs. 0";
  const annualSavings = report
    ? formatInrAscii(report.summary.annualSelfServeSavings)
    : "Rs. 0";
  const currentSpend = report
    ? `${formatInrAscii(report.summary.currentMonthlySpend)}/mo`
    : "Rs. 0/mo";
  const optimisedSpend = report
    ? `${formatInrAscii(report.summary.optimisedMonthlySpend)}/mo`
    : "Rs. 0/mo";
  const savingsPct = report ? `${report.summary.savingsPct}%` : "0%";
  const lineCount = report ? report.summary.lines.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#ffffff",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#059669",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 800,
              }}
            >
              TT
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px", fontSize: "28px", fontWeight: 700 }}>
              TokenTrim <span style={{ color: "#94a3b8", fontWeight: 500 }}>by Meterline</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#1e293b",
              color: "#cbd5e1",
              padding: "8px 18px",
              borderRadius: "999px",
              fontSize: "18px",
            }}
          >
            {lineCount} Workload {lineCount === 1 ? "Line" : "Lines"} Audited
          </div>
        </div>

        {/* Center hero savings */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", fontSize: "24px", color: "#34d399", fontWeight: 600, textTransform: "uppercase", letterSpacing: "2px" }}>
            Projected LLM API Savings
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "20px" }}>
            <span style={{ fontSize: "92px", fontWeight: 800, color: "#ffffff", lineHeight: 1 }}>
              {annualSavings}/yr
            </span>
            <span style={{ fontSize: "34px", fontWeight: 700, color: "#34d399" }}>
              ({savingsPct} cut)
            </span>
          </div>
          <div style={{ display: "flex", fontSize: "28px", color: "#cbd5e1" }}>
            {monthlySavings}/mo saved via model right-sizing, caching, batching & routing
          </div>
        </div>

        {/* Bottom comparison strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: "#1e293b",
            borderRadius: "18px",
            padding: "24px 32px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>Current Monthly Spend</span>
            <span style={{ fontSize: "34px", fontWeight: 700, color: "#f8fafc" }}>{currentSpend}</span>
          </div>
          <div style={{ display: "flex", fontSize: "32px", color: "#34d399", fontWeight: 700 }}>→</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>Optimised Monthly Spend</span>
            <span style={{ fontSize: "34px", fontWeight: 700, color: "#34d399" }}>{optimisedSpend}</span>
          </div>
          <div style={{ display: "flex", fontSize: "18px", color: "#94a3b8" }}>
            Shareable TokenTrim report
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

import type { Metadata } from "next";
import "./globals.css";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  alternates: {
    canonical: "/",
  },
  title: "TokenTrim by Meterline — Cut Your LLM API Bill Without Losing Quality",
  description:
    "Free LLM cost optimizer. Paste your workload in plain English or enter token volumes to see exact savings from model downgrades, prompt caching, batching, and routing.",
  openGraph: {
    title: "TokenTrim — Cut Your LLM API Bill Without Losing Quality",
    description:
      "Instant, deterministic LLM cost breakdown across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Llama.",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim — LLM Cost Optimizer",
    description:
      "See how much you overpay on LLM APIs in 30 seconds. No signup required.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}

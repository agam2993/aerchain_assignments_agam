import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aerchain AI — Kill the Quote Spreadsheet",
  description:
    "End-to-end AI RFx authoring, messy multi-format quote normalization with cell-level provenance, and natural-language award analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}

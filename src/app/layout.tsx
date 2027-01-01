import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "동네AI처방 | Local GEO Radar",
  description:
    "GenRank.com API v2 기반 로컬 상권 AI 맹점 지수, 공략 기회 지수, 결정론적 GEO 처방 엔진",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

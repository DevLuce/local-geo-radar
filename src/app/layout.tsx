import type { Metadata } from "next";
import { IBM_Plex_Mono, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-kr",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono-data",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AI상권레이더 | Local AI Radar",
  description:
    "전국 75개 지역에서 ChatGPT·Gemini 같은 해외 AI와 네이버 AI가 어디를 추천하는지 비교하고, 우리 가게 맞춤 AI 노출 전략을 확인하세요. Source: GenRank.com",
  openGraph: {
    title: "AI상권레이더 | Local AI Radar",
    description:
      "전국 75개 지역 해외 AI와 네이버 AI 추천 차이 지도, 공략 기회 점수, 바로 실행할 AI 노출 전략",
    siteName: "AI상권레이더",
    locale: "ko_KR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${notoSansKr.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

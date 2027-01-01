import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";

interface SiteHeaderProps {
  weekStart?: string | null;
  searchSlot?: ReactNode;
  activePath?: "/" | "/diagnose" | "/report" | "/methodology";
}

export function SiteHeader({
  weekStart,
  searchSlot,
  activePath = "/",
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#EAEDF1] bg-white/95 backdrop-blur-sm print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-[#191F28] transition-opacity hover:opacity-85"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="flex flex-col leading-none">
              <span className="text-[15px] font-bold tracking-[-0.02em] text-[#191F28]">
                AI상권레이더
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-[0.04em] text-[#6B7684]">
                LOCAL AI RADAR
              </span>
            </span>
          </Link>

          {weekStart ? (
            <span className="hidden items-center gap-1.5 rounded-full bg-[#F2F4F7] px-2.5 py-1 text-xs text-[#4E5968] md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
              <span className="font-data font-semibold text-[#191F28]">
                {weekStart}
              </span>
              <span>기준</span>
            </span>
          ) : null}
        </div>

        {searchSlot ? (
          <div className="order-3 w-full md:order-2 md:max-w-md md:flex-1">
            {searchSlot}
          </div>
        ) : null}

        <nav
          aria-label="주요 메뉴"
          className="order-2 flex items-center gap-1 text-sm md:order-3"
        >
          <Link
            href="/"
            className={`rounded-xl px-3.5 py-2 font-semibold transition-colors ${
              activePath === "/"
                ? "bg-[#EFF6FF] text-[#2563EB]"
                : "text-[#4E5968] hover:bg-[#F2F4F7] hover:text-[#191F28]"
            }`}
          >
            AI 추천 지도
          </Link>
          <Link
            href="/methodology"
            className={`rounded-xl px-3.5 py-2 font-semibold transition-colors ${
              activePath === "/methodology"
                ? "bg-[#EFF6FF] text-[#2563EB]"
                : "text-[#4E5968] hover:bg-[#F2F4F7] hover:text-[#191F28]"
            }`}
          >
            계산 방법
          </Link>
        </nav>
      </div>
    </header>
  );
}

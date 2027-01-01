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
    <header className="sticky top-0 z-30 border-b border-[#E4E0D8] bg-[#FFFFFF]/95 backdrop-blur-sm print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-[#14161A] transition-opacity hover:opacity-85"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="flex flex-col leading-none">
              <span className="text-[15px] font-bold tracking-[-0.02em] text-[#14161A]">
                AI상권레이더
              </span>
              <span className="mt-0.5 font-data text-[10px] font-medium tracking-[0.04em] text-[#6C727E]">
                LOCAL AI RADAR
              </span>
            </span>
          </Link>

          {weekStart ? (
            <span className="hidden items-center gap-1.5 border-l border-[#E4E0D8] pl-3.5 text-xs text-[#4A505A] md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F6E66]" />
              <span className="font-data font-semibold text-[#14161A]">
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
            className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
              activePath === "/"
                ? "bg-[#14161A] text-white"
                : "text-[#4A505A] hover:bg-[#F1EFE9] hover:text-[#14161A]"
            }`}
          >
            AI 추천 지도
          </Link>
          <Link
            href="/methodology"
            className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
              activePath === "/methodology"
                ? "bg-[#14161A] text-white"
                : "text-[#4A505A] hover:bg-[#F1EFE9] hover:text-[#14161A]"
            }`}
          >
            계산 방법
          </Link>
        </nav>
      </div>
    </header>
  );
}

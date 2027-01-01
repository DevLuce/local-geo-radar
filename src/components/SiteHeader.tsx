import Link from "next/link";
import type { ReactNode } from "react";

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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-80"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tracking-tight text-white"
              aria-hidden="true"
            >
              RX
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-bold tracking-tight text-slate-900">
                동네AI처방
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Local GEO Radar
              </span>
            </span>
          </Link>

          {weekStart ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>기준 주간</span>
              <span className="font-semibold text-slate-800 tabular-nums">
                {weekStart}
              </span>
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
          className="order-2 flex items-center gap-1.5 text-sm md:order-3"
        >
          <Link
            href="/"
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              activePath === "/"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            맹점 지도
          </Link>
          <Link
            href="/methodology"
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              activePath === "/methodology"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            산출 근거
          </Link>
        </nav>
      </div>
    </header>
  );
}

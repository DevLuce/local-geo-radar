export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="space-y-4 border border-slate-200 bg-white p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Phase 0 · Core Engine &amp; Gate 0 Ready
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          동네AI처방 (Local GEO Radar)
        </h1>
        <p className="text-sm leading-relaxed text-slate-700">
          GenRank.com API v2 실시간 연동 준비 단계입니다. Gate 0 스키마 프로브 완료 후
          상권 진단 및 리포트 화면이 연결됩니다.
        </p>
        <p className="pt-2 text-xs text-slate-500">
          Source: GenRank.com · Maintained by DevLuce
        </p>
      </div>
    </main>
  );
}

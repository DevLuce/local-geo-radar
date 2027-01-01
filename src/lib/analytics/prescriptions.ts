import { CITATION_CHANNEL_LABELS } from "@/lib/analytics/citations";
import type {
  CitationAggregation,
  CitationChannel,
  DivergenceResult,
  OpportunityResult,
  Prescription,
  PrescriptionMode,
  PrescriptionPriority,
  RepresentativeQuestion,
} from "@/lib/genrank/types";

export interface PrescriptionInput {
  mode?: PrescriptionMode;
  categoryName: string;
  regionName?: string | null;
  divergence: DivergenceResult;
  opportunity: OpportunityResult;
  citations: CitationAggregation;
  questions?: readonly RepresentativeQuestion[];
  /** Maximum prescriptions returned (clamped to 3..5, default 5). */
  maxItems?: number;
}

const PRIORITY_ORDER: Record<PrescriptionPriority, number> = {
  urgent: 0,
  opportunity: 1,
  expand: 2,
  defense: 3,
};

const PRIORITY_BADGE_KO: Record<PrescriptionPriority, string> = {
  urgent: "긴급",
  opportunity: "기회",
  expand: "확장",
  defense: "방어",
};

const LOCAL_ONLY_CHANNELS = new Set<CitationChannel>(["naver_place", "daangn"]);

function pickExampleQuestions(
  questions: readonly RepresentativeQuestion[],
  limit = 3,
): string[] {
  return questions
    .map((q) => q.text.trim())
    .filter((text) => text.length > 0)
    .slice(0, limit);
}

function formatSubject(
  categoryName: string,
  regionName: string | null | undefined,
  mode: PrescriptionMode,
): string {
  if (mode === "local" && regionName && regionName.trim().length > 0) {
    return `${regionName.trim()} ${categoryName.trim()}`;
  }
  return categoryName.trim();
}

function buildChannelSupplementActions(channel: CitationChannel, subject: string): string[] {
  switch (channel) {
    case "naver_blog":
      return [
        `${subject} 관련 실제 이용 과정·비용·비교 기준이 담긴 정보형 블로그 글 주 2회 발행`,
        "질문형 소제목과 핵심 요약 표를 상단에 배치해 AI 답변 추출률 개선",
      ];
    case "naver_place":
      return [
        "네이버 플레이스 영업시간·가격표·대표 키워드 및 예약 안내 항목 누락 없이 최신화",
        "구체적인 시술·서비스 맥락이 담긴 실방문 리뷰가 꾸준히 축적되도록 안내 동선 정비",
      ];
    case "naver_cafe":
      return [
        `${subject} 핵심 이용자 커뮤니티에서 자주 묻는 비교 기준을 공식 Q&A 콘텐츠로 정리`,
        "후기·경험담에서 반복 언급되는 강점 키워드를 공식 소개 문구와 일관되게 통일",
      ];
    case "daangn":
      return [
        "당근 비즈프로필 기본 정보·가격 안내·최근 소식을 월 2회 이상 최신 상태로 유지",
        "동네 생활 질문에서 반복되는 이용 팁과 주차·예약 정보를 명확히 공개",
      ];
    case "youtube":
      return [
        `${subject} 선택 기준과 자주 묻는 질문을 3분 내외 설명 영상으로 제작하고 자막·설명란 구조화`,
        "영상 제목과 설명 첫 단락에 상호명·핵심 서비스·대상 고객을 명확히 기재",
      ];
    case "external_blog":
      return [
        "티스토리·브런치 등 외부 아티클 채널에 심층 가이드 및 비교 칼럼 발행",
        "공식 사이트와 외부 블로그의 상호명·서비스명·가격 표기를 동일하게 정합성 유지",
      ];
    case "vertical_media":
      return [
        `${subject} 주요 업종 버티컬 플랫폼 및 언론 소개 페이지의 프로필·가격·연락처 최신화`,
        "공식 보도자료·전문 칼럼에 검증 가능한 수치와 서비스 차별점을 구조화해 기재",
      ];
    case "official_other":
      return [
        "공식 홈페이지 핵심 랜딩 페이지에 FAQ·가격·서비스 비교표를 텍스트 기반으로 명확히 게시",
        "검색 및 AI 크롤러 접근 가능 여부(robots.txt, sitemap.xml)와 메타 정보 점검",
      ];
  }
}

export function generatePrescriptions(input: PrescriptionInput): Prescription[] {
  const mode: PrescriptionMode = input.mode ?? "local";
  const maxItems = Math.max(3, Math.min(5, Math.trunc(input.maxItems ?? 5)));
  const subject = formatSubject(input.categoryName, input.regionName, mode);
  const questions = input.questions ?? [];
  const exampleQuestions = pickExampleQuestions(questions, 3);
  const shares = input.citations.shareByChannel;

  const matched: Prescription[] = [];
  const coveredChannels = new Set<CitationChannel>();

  // R1: Naver Blog >= 35%
  if (shares.naver_blog >= 35) {
    coveredChannels.add("naver_blog");
    matched.push({
      id: "rx-r1-naver-blog",
      ruleId: "R1",
      priority: "urgent",
      badgeKo: PRIORITY_BADGE_KO.urgent,
      title: "네이버 블로그 정보형 포스팅 집중 보강",
      rationale: `${subject} AI 답변 인용의 ${shares.naver_blog.toFixed(1)}%가 네이버 블로그에서 발생하고 있습니다.`,
      actions: [
        `${subject} 대표 질문에 직접 답하는 정보형·비교형 블로그 글을 주 2~3회 집중 발행`,
        "이미지 위주 홍보 글 대신 가격 기준·선택 포인트·자주 묻는 질문을 구조화된 텍스트로 작성",
      ],
      exampleQuestions,
      relatedChannel: "naver_blog",
      isFallback: false,
    });
  }

  // R2: Naver Place/Map >= 15% (Local mode only)
  if (mode === "local" && shares.naver_place >= 15) {
    coveredChannels.add("naver_place");
    matched.push({
      id: "rx-r2-naver-place",
      ruleId: "R2",
      priority: "urgent",
      badgeKo: PRIORITY_BADGE_KO.urgent,
      title: "네이버 플레이스 기본정보·대표 키워드·방문자 리뷰 최신화",
      rationale: `${subject} AI 답변 인용의 ${shares.naver_place.toFixed(1)}%가 네이버 플레이스/지도 데이터에 기반합니다.`,
      actions: [
        "네이버 플레이스 대표 키워드, 진료/영업시간, 가격표, 주차·예약 정보를 최신 기준으로 정비",
        "서비스 세부 항목이 구체적으로 언급되는 실방문 리뷰가 꾸준히 쌓이도록 현장 안내 강화",
      ],
      exampleQuestions,
      relatedChannel: "naver_place",
      isFallback: false,
    });
  }

  // R3: Divergence Score >= 50
  if (input.divergence.score >= 50) {
    coveredChannels.add("official_other");
    matched.push({
      id: "rx-r3-global-faq",
      ruleId: "R3",
      priority: "opportunity",
      badgeKo: PRIORITY_BADGE_KO.opportunity,
      title: "해외 AI용 공식 홈페이지 FAQ·가격·서비스 정보 구조화",
      rationale:
        input.divergence.method === "group_weighted_jaccard"
          ? `해외 AI와 국내 AI 간 맹점 지수가 ${input.divergence.score}점으로 높아, 해외 AI가 직접 참조할 공식 웹 정보 보강이 필요합니다.`
          : `AI 모델 간 추천 편차 지수가 ${input.divergence.score}점으로 커서, 공식 웹사이트의 구조화된 기준 정보 확보가 중요합니다.`,
      actions: [
        "공식 홈페이지에 대표 질문 기반 FAQ 섹션과 서비스·가격·차별점 비교표를 HTML 텍스트로 게시",
        "JSON-LD(FAQPage, Organization 또는 LocalBusiness) 구조화 데이터와 robots.txt AI 크롤러 허용 상태 점검",
      ],
      exampleQuestions,
      relatedChannel: "official_other",
      isFallback: false,
    });
  }

  // R4: Opportunity Score >= 60
  if (input.opportunity.score >= 60) {
    const scopeLabel = mode === "local" ? "빈틈 상권" : "빈틈 카테고리";
    matched.push({
      id: "rx-r4-opportunity-sprint",
      ruleId: "R4",
      priority: "opportunity",
      badgeKo: PRIORITY_BADGE_KO.opportunity,
      title: `선두 미고착 ${scopeLabel} — 4~8주 집중 콘텐츠 발행 권고`,
      rationale: `공략 기회 지수가 ${input.opportunity.score}점(${input.opportunity.grade}등급)으로 선두 고착도가 낮아 단기 순위 진입 여지가 큽니다.`,
      actions: [
        "4~8주 집중 캠페인 기간을 정해 상위 인용 채널 중심으로 대표 질문별 핵심 문서를 순차 발행",
        "주간 GenRank 회차 갱신 시점마다 모델별 노출 변화를 추적해 미노출 질문부터 보완",
      ],
      exampleQuestions,
      isFallback: false,
    });
  }

  // R5: YouTube or Daangn >= 10% (Local mode only)
  if (mode === "local" && (shares.youtube >= 10 || shares.daangn >= 10)) {
    const activeChannels: string[] = [];
    if (shares.youtube >= 10) {
      coveredChannels.add("youtube");
      activeChannels.push(`유튜브 ${shares.youtube.toFixed(1)}%`);
    }
    if (shares.daangn >= 10) {
      coveredChannels.add("daangn");
      activeChannels.push(`당근 ${shares.daangn.toFixed(1)}%`);
    }
    const primaryChannel: CitationChannel =
      shares.youtube >= shares.daangn ? "youtube" : "daangn";

    matched.push({
      id: "rx-r5-video-local-community",
      ruleId: "R5",
      priority: "expand",
      badgeKo: PRIORITY_BADGE_KO.expand,
      title: "영상/로컬 커뮤니티 신뢰 신호 보강",
      rationale: `${subject} 인용 출처에서 ${activeChannels.join(" · ")} 비중이 확인되어 멀티포맷·지역 커뮤니티 신뢰 신호가 중요합니다.`,
      actions: [
        "유튜브 핵심 질문 답변 영상의 제목·설명란·자막에 지역명과 전문 서비스 키워드를 명확히 반영",
        "당근 비즈프로필 소식과 지역 고객 Q&A를 최신 상태로 관리해 로컬 추천 신뢰도 강화",
      ],
      exampleQuestions,
      relatedChannel: primaryChannel,
      isFallback: false,
    });
  }

  // R6: Official site + Vertical/Media >= 20%
  const officialAndVerticalShare = Number(
    (shares.official_other + shares.vertical_media).toFixed(1),
  );
  if (officialAndVerticalShare >= 20) {
    coveredChannels.add("vertical_media");
    coveredChannels.add("official_other");
    matched.push({
      id: "rx-r6-official-vertical-consistency",
      ruleId: "R6",
      priority: "defense",
      badgeKo: PRIORITY_BADGE_KO.defense,
      title: "공식 사이트 및 업종 전문 플랫폼 정보 일치성 점검",
      rationale: `공식 홈페이지(${shares.official_other.toFixed(1)}%)와 언론·버티컬 플랫폼(${shares.vertical_media.toFixed(1)}%) 합산 인용 비중이 ${officialAndVerticalShare.toFixed(1)}%입니다.`,
      actions: [
        "공식 웹사이트와 업종 전문 플랫폼(모두닥·강남언니·캐치테이블 등) 간 상호명·주소·가격·대표 서비스 표기를 완전히 일치",
        "오래된 이벤트·폐지된 상품 안내를 정리해 AI가 구버전 정보를 인용하지 않도록 방어",
      ],
      exampleQuestions,
      relatedChannel:
        shares.vertical_media >= shares.official_other
          ? "vertical_media"
          : "official_other",
      isFallback: false,
    });
  }

  // Sort matched rules by priority while preserving rule order within same priority
  matched.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  // Fallback supplement when fewer than 3 rules matched:
  // Use top 2 cited channels + representative questions so we always return 3..5 concrete prescriptions.
  const result: Prescription[] = [...matched];

  if (result.length < 3) {
    const candidateChannels = input.citations.topChannels.filter((summary) => {
      if (coveredChannels.has(summary.channel)) return false;
      if (mode === "brand" && LOCAL_ONLY_CHANNELS.has(summary.channel)) {
        return false;
      }
      return true;
    });

    for (const summary of candidateChannels.slice(0, 2)) {
      if (result.length >= 3) break;
      coveredChannels.add(summary.channel);
      const topDomainNames = summary.topDomains.slice(0, 2).map((d) => d.domain);
      const domainNote =
        topDomainNames.length > 0 ? ` (주요 도메인: ${topDomainNames.join(", ")})` : "";

      result.push({
        id: `rx-fallback-channel-${summary.channel}`,
        ruleId: "FALLBACK_CHANNEL",
        priority: "opportunity",
        badgeKo: PRIORITY_BADGE_KO.opportunity,
        title: `상위 인용 채널(${CITATION_CHANNEL_LABELS[summary.channel]}) 콘텐츠 우선 보강`,
        rationale: `${subject} 실측 인용 출처 중 ${summary.labelKo} 비중이 ${summary.sharePct.toFixed(1)}%로 상위권입니다${domainNote}.`,
        actions: buildChannelSupplementActions(summary.channel, subject),
        exampleQuestions,
        relatedChannel: summary.channel,
        isFallback: true,
      });
    }
  }

  if (result.length < 3 && exampleQuestions.length > 0) {
    result.push({
      id: "rx-fallback-questions",
      ruleId: "FALLBACK_QUESTION",
      priority: "expand",
      badgeKo: PRIORITY_BADGE_KO.expand,
      title: "AI 실측 대표 질문 직접 대응 Q&A 문서 구축",
      rationale: `${subject}에서 AI가 실제로 평가하는 대표 질문(${exampleQuestions.length}건)에 직접 답하는 구조화 콘텐츠를 확보해야 합니다.`,
      actions: [
        `대표 질문("${exampleQuestions[0]}")을 제목·소제목에 자연스럽게 반영한 답변형 가이드 작성`,
        "질문별 추천 기준·가격 범위·이용 대상 비교표를 정리해 AI 요약 인용 가능성 극대화",
      ],
      exampleQuestions,
      isFallback: true,
    });
  }

  // Final deterministic baseline guard if citations and questions were both sparse
  const baselineSupplements: Prescription[] = [
    {
      id: "rx-fallback-baseline-structured",
      ruleId: "FALLBACK_BASELINE",
      priority: "defense",
      badgeKo: PRIORITY_BADGE_KO.defense,
      title: "공식 채널 핵심 정보(서비스·가격·FAQ) 구조화 정비",
      rationale: `${subject} 관련 AI 추천 기준에서 기본 정보 누락을 방지하기 위한 필수 GEO 기반 작업입니다.`,
      actions: [
        "공식 페이지 상단에 핵심 서비스 요약, 가격 기준, 이용 절차를 텍스트 표 형태로 명확히 정리",
        "외부 채널에 흩어진 브랜드명·연락처·대표 설명을 단일 표준 문구로 통일",
      ],
      exampleQuestions,
      relatedChannel: "official_other",
      isFallback: true,
    },
    {
      id: "rx-fallback-baseline-evidence",
      ruleId: "FALLBACK_BASELINE",
      priority: "expand",
      badgeKo: PRIORITY_BADGE_KO.expand,
      title: "검증 가능한 비교 근거·실제 후기 콘텐츠 축적",
      rationale: `${subject} 추천 시 AI 모델이 신뢰할 수 있는 구체적 근거와 비교 맥락을 확보해야 합니다.`,
      actions: [
        "고객이 자주 비교하는 선택 기준 3~5가지를 중심으로 객관적인 안내 콘텐츠 발행",
        "서비스 결과·이용 조건·주의사항을 투명하게 기재해 AI 답변 내 신뢰도 확보",
      ],
      exampleQuestions,
      isFallback: true,
    },
    {
      id: "rx-fallback-baseline-tracking",
      ruleId: "FALLBACK_BASELINE",
      priority: "defense",
      badgeKo: PRIORITY_BADGE_KO.defense,
      title: "주간 AI 모델별 노출 추이 정기 점검 루틴 수립",
      rationale: `GenRank 주간 회차 갱신에 맞춰 ${subject} 내 모델별 순위와 인용 채널 변화를 추적해야 합니다.`,
      actions: [
        "매주 새 회차 완료 후 주요 AI 모델별 1~5위 변동과 신규 인용 도메인을 점검",
        "노출이 약한 모델 그룹의 선호 출처를 중심으로 다음 주 콘텐츠 우선순위 재배치",
      ],
      exampleQuestions,
      isFallback: true,
    },
  ];

  for (const supplement of baselineSupplements) {
    if (result.length >= 3) break;
    result.push(supplement);
  }

  return result.slice(0, maxItems);
}

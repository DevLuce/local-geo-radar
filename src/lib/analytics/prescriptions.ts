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
  urgent: "가장 급함",
  opportunity: "지금 기회",
  expand: "함께 추천",
  defense: "기본 점검",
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
        `${subject} 이용 과정과 비용, 비교 기준을 자세히 적은 블로그 글을 일주일에 2편씩 올려 보세요.`,
        "글 맨 위에 질문형 소제목과 요약 표를 넣으면 AI가 우리 가게 내용을 훨씬 잘 인용해요.",
      ];
    case "naver_place":
      return [
        "네이버 플레이스의 영업시간, 가격표, 대표 키워드, 예약 안내에 빠진 항목이 없도록 최신으로 채워 두세요.",
        "방문 손님이 구체적인 서비스 경험을 남길 수 있도록 현장 리뷰 안내를 정비해 보세요.",
      ];
    case "naver_cafe":
      return [
        `${subject} 지역 카페에서 자주 올라오는 비교 질문을 모아 공식 Q&A 글로 정리해 두세요.`,
        "후기에서 자주 언급되는 우리 가게 강점을 네이버 플레이스와 홈페이지 소개 글에도 똑같이 적어 두세요.",
      ];
    case "daangn":
      return [
        "당근 비즈프로필의 기본 정보, 가격 안내, 최근 소식을 한 달에 2번 이상 업데이트하세요.",
        "동네 손님이 자주 묻는 주차, 예약, 이용 팁을 프로필에 바로 보이게 적어 두세요.",
      ];
    case "youtube":
      return [
        `${subject} 선택 기준과 자주 묻는 질문을 3분 안팎의 짧은 설명 영상으로 올리고 자막과 설명란을 꼼꼼히 적으세요.`,
        "영상 제목과 설명 첫 줄에 가게 이름, 핵심 서비스, 추천 대상을 분명하게 넣어 두세요.",
      ];
    case "external_blog":
      return [
        "티스토리나 브런치에 업종 선택 가이드와 비교 글을 꾸준히 발행해 보세요.",
        "홈페이지와 외부 블로그에 적힌 가게 이름, 서비스명, 가격 표기를 하나로 통일하세요.",
      ];
    case "vertical_media":
      return [
        `${subject} 관련 전문 플랫폼과 언론 소개 페이지의 프로필, 가격, 연락처를 최신 정보로 맞춰 두세요.`,
        "소개 글에 실제 확인 가능한 서비스 특징과 이용 기준을 정리해 적어 두세요.",
      ];
    case "official_other":
      return [
        "홈페이지 주요 페이지에 자주 묻는 질문(FAQ)과 가격·서비스 비교표를 글자(텍스트)로 올려 두세요.",
        "검색과 AI 수집이 막혀 있지 않은지 robots.txt와 사이트맵 설정을 점검해 보세요.",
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
      title: "네이버 블로그에 정보성 글부터 늘리세요",
      rationale: `${subject} 질문에서 AI가 참고한 출처의 ${shares.naver_blog.toFixed(1)}%가 네이버 블로그예요.`,
      actions: [
        `${subject} 손님이 자주 묻는 질문에 바로 답하는 블로그 글을 일주일에 2~3편 꾸준히 올려 보세요.`,
        "사진 위주 홍보 글보다 가격 기준, 선택 포인트, 자주 묻는 질문을 글자로 정리해 두면 AI가 잘 인용해요.",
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
      title: "네이버 플레이스 정보와 방문자 리뷰를 최신으로 관리하세요",
      rationale: `${subject} AI 답변의 ${shares.naver_place.toFixed(1)}%가 네이버 플레이스와 지도 정보를 참고했어요.`,
      actions: [
        "대표 키워드, 영업·진료시간, 가격표, 주차와 예약 안내에 빠진 곳이 없도록 플레이스 정보를 정비하세요.",
        "방문 손님이 받은 서비스나 시술 내용을 구체적으로 남길 수 있도록 현장 리뷰 안내를 다듬어 보세요.",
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
      title: "홈페이지에 자주 묻는 질문(FAQ)과 가격표를 정리하세요",
      rationale:
        input.divergence.method === "group_weighted_jaccard"
          ? `해외 AI와 네이버 AI의 추천 차이가 ${input.divergence.score}점으로 커요. ChatGPT·Gemini 같은 해외 AI가 바로 읽을 수 있는 공식 웹 정보가 필요해요.`
          : `AI마다 추천하는 곳이 달라 차이 점수가 ${input.divergence.score}점이에요. 어떤 AI가 찾아와도 같은 내용을 읽을 수 있게 공식 웹 정보를 정리해야 해요.`,
      actions: [
        "홈페이지에 손님이 자주 묻는 질문(FAQ)과 서비스·가격·특장점 표를 이미지가 아닌 글자(텍스트)로 올려 두세요.",
        "홈페이지 관리자에게 검색·AI 수집이 막혀 있지 않은지(크롤링 허용과 매장 기본 정보 표시) 점검해 달라고 요청하세요.",
      ],
      exampleQuestions,
      relatedChannel: "official_other",
      isFallback: false,
    });
  }

  // R4: Opportunity Score >= 60
  if (input.opportunity.score >= 60) {
    const scopeLabel = mode === "local" ? "빈틈 상권" : "빈틈 분야";
    matched.push({
      id: "rx-r4-opportunity-sprint",
      ruleId: "R4",
      priority: "opportunity",
      badgeKo: PRIORITY_BADGE_KO.opportunity,
      title: `지금이 ${scopeLabel}이에요. 4~8주 집중으로 글을 발행하세요`,
      rationale: `공략 기회 점수가 ${input.opportunity.score}점(${input.opportunity.grade}등급)으로, 아직 독점 1위가 굳어지지 않아 지금 움직이면 순위에 오르기 좋아요.`,
      actions: [
        "앞으로 4~8주 동안 AI가 가장 많이 참고하는 채널에 손님 대표 질문별 안내 글을 순서대로 올려 보세요.",
        "매주 새 데이터가 업데이트될 때마다 AI별 추천 변화를 확인하고, 아직 빠진 질문부터 채워 나가세요.",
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
      title: "유튜브 영상과 당근 소식으로 동네 신뢰도를 높이세요",
      rationale: `${subject} 참고 출처에서 ${activeChannels.join(", ")} 비중이 높아요. 글뿐 아니라 영상과 동네 커뮤니티 소식도 AI 추천에 반영돼요.`,
      actions: [
        "유튜브 설명 영상의 제목·설명란·자막에 동네 이름과 핵심 서비스 키워드를 자연스럽게 넣어 두세요.",
        "당근 비즈프로필 소식과 동네 손님 Q&A를 한 달에 2번 이상 최신 상태로 관리해 보세요.",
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
    const r6Rationale =
      shares.official_other > 0 && shares.vertical_media > 0
        ? `공식 홈페이지(${shares.official_other.toFixed(1)}%)와 언론·전문 플랫폼(${shares.vertical_media.toFixed(1)}%)이 전체 참고 출처의 ${officialAndVerticalShare.toFixed(1)}%를 차지해요.`
        : shares.official_other > 0
          ? `공식 홈페이지가 전체 참고 출처의 ${shares.official_other.toFixed(1)}%를 차지해요.`
          : `언론·전문 플랫폼이 전체 참고 출처의 ${shares.vertical_media.toFixed(1)}%를 차지해요.`;
    matched.push({
      id: "rx-r6-official-vertical-consistency",
      ruleId: "R6",
      priority: "defense",
      badgeKo: PRIORITY_BADGE_KO.defense,
      title: "홈페이지와 전문 플랫폼의 매장 정보를 똑같이 맞추세요",
      rationale: r6Rationale,
      actions: [
        "홈페이지와 업종 전문 플랫폼·지도 서비스에 적힌 가게 이름, 주소, 가격, 대표 서비스를 하나로 통일하세요.",
        "이미 끝난 이벤트나 예전 가격표는 정리해 AI가 오래된 정보를 안내하지 않도록 막아 두세요.",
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
        title: `${CITATION_CHANNEL_LABELS[summary.channel]} 콘텐츠부터 보강하세요`,
        rationale: `${subject} 질문에서 AI가 자주 참고한 채널 중 ${summary.labelKo} 비중이 ${summary.sharePct.toFixed(1)}%예요${domainNote}.`,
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
      title: "손님이 AI에 묻는 대표 질문에 직접 답하는 글을 만드세요",
      rationale: `${subject}에서 AI가 실제로 평가하는 대표 질문(${exampleQuestions.length}건)에 바로 답하는 글이 있어야 추천 후보에 오르기 쉬워요.`,
      actions: [
        `"${exampleQuestions[0]}" 같은 대표 질문을 제목과 소제목에 자연스럽게 넣은 안내 글을 작성해 보세요.`,
        "추천 기준, 가격 범위, 이용 대상 비교표를 함께 적어 두면 AI가 답변에 인용하기 좋아요.",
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
      title: "공식 채널의 서비스·가격·FAQ 기본 정보를 정리하세요",
      rationale: `${subject} 추천 과정에서 우리 가게 기본 정보가 빠지지 않도록 먼저 챙겨야 할 기초 작업이에요.`,
      actions: [
        "공식 페이지 상단에 핵심 서비스 요약, 가격 기준, 이용 순서를 글자(텍스트) 표로 정리해 두세요.",
        "여러 사이트에 흩어진 가게 이름, 연락처, 대표 소개 문구를 하나로 통일하세요.",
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
      title: "손님이 비교하기 쉬운 안내 글과 실제 후기를 쌓으세요",
      rationale: `${subject} 추천 시 AI가 우리 가게를 믿고 소개할 수 있는 구체적인 근거가 필요해요.`,
      actions: [
        "손님이 자주 비교하는 선택 기준 3~5가지를 중심으로 알기 쉬운 안내 글을 발행해 보세요.",
        "이용 조건, 장점, 주의사항을 솔직하게 적어 두면 AI 답변에서 신뢰도가 높아져요.",
      ],
      exampleQuestions,
      isFallback: true,
    },
    {
      id: "rx-fallback-baseline-tracking",
      ruleId: "FALLBACK_BASELINE",
      priority: "defense",
      badgeKo: PRIORITY_BADGE_KO.defense,
      title: "매주 AI별 추천 순위 변화를 함께 점검하세요",
      rationale: `매주 새 데이터가 업데이트될 때마다 ${subject}의 AI별 순위와 참고 출처 변화를 확인해 두면 대응이 빨라져요.`,
      actions: [
        "매주 새 기준일이 올라오면 해외 AI와 네이버 AI의 1~5위 변동과 새로 인용된 사이트를 확인하세요.",
        "노출이 약한 AI가 주로 참고하는 채널부터 다음 주 콘텐츠 우선순위를 잡아 보세요.",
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

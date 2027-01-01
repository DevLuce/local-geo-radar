import fs from "node:fs";
import path from "node:path";

const DEFAULT_BASE_URL = "https://www.genrank.com/api/v2";
const MAX_PROBE_CALLS = 6;

const HEADER_NAMES_TO_INSPECT = [
  "etag",
  "cache-control",
  "x-quota-limit",
  "x-quota-remaining",
  "x-quota-month-limit",
  "x-quota-month-remaining",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-genrank-stale",
  "retry-after",
] as const;

const CI_EXACT_KEYS = new Set(["ci", "ci95", "ci_95"]);

const CI_KEY_PATTERNS = [
  "ci95",
  "ci_95",
  "ci_low",
  "ci_high",
  "ci_lower",
  "ci_upper",
  "confidence_interval",
  "confidence",
  "margin_of_error",
  "lower_bound",
  "upper_bound",
];

interface ProbeResponse<T = unknown> {
  endpoint: string;
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  data: T | null;
  errorText?: string;
}

function loadEnvLocalFile(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    return {};
  }

  const content = fs.readFileSync(envPath, "utf8");
  const parsed: Record<string, string> = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).trim();
    }

    if (key) {
      parsed[key] = value;
    }
  }

  return parsed;
}

function resolveConfig(): { apiKey: string | null; baseUrl: string } {
  const envLocal = loadEnvLocalFile();
  const rawKey = (process.env.GENRANK_API_KEY ?? envLocal.GENRANK_API_KEY ?? "").trim();
  const rawBaseUrl = (
    process.env.GENRANK_API_BASE_URL ??
    envLocal.GENRANK_API_BASE_URL ??
    DEFAULT_BASE_URL
  ).trim();

  const normalizedBaseUrl = rawBaseUrl.replace(/\/+$/, "");

  return {
    apiKey: rawKey.length > 0 ? rawKey : null,
    baseUrl: normalizedBaseUrl || DEFAULT_BASE_URL,
  };
}

function printMissingKeyGuide(): void {
  console.error(`
[Gate 0 프로브 중단] GENRANK_API_KEY 환경변수가 설정되지 않았습니다.

설정 방법:
  1. https://www.genrank.com/api-key 에서 API 키(grk_...)를 발급받으세요.
  2. 프로젝트 루트에 .env.local 파일을 만들고 아래 항목을 입력하세요:
     GENRANK_API_KEY=<발급받은_키>
  3. 다시 실행하세요:
     npm run probe:genrank

주의: .env.local은 .gitignore에 포함되어 있으며, 이 스크립트는 API 키 값을 출력하거나 저장하지 않습니다.
`.trim());
}

function collectMatchingKeys(
  value: unknown,
  patterns: readonly string[],
  depth = 0,
  prefix = "",
  found = new Set<string>(),
): string[] {
  if (depth > 4 || value === null || value === undefined) {
    return [...found];
  }

  if (Array.isArray(value)) {
    for (const item of value.slice(0, 3)) {
      collectMatchingKeys(item, patterns, depth + 1, `${prefix}[]`, found);
    }
    return [...found];
  }

  if (typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      const fullPath = prefix ? `${prefix}.${k}` : k;
      if (
        CI_EXACT_KEYS.has(lower) ||
        patterns.some((p) => lower === p || lower.includes(p))
      ) {
        found.add(fullPath);
      }
      collectMatchingKeys(v, patterns, depth + 1, fullPath, found);
    }
  }

  return [...found];
}

function extractKeys(obj: unknown): string[] {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return [];
  }
  return Object.keys(obj as Record<string, unknown>);
}

interface RunsApiResponse {
  runs?: Array<{
    id?: string;
    week_start?: string;
    scope?: string;
    status?: string;
    questions_total?: number;
    questions_completed?: number;
    completed_at?: string | null;
  }>;
}

interface RegionsApiResponse {
  regions?: Array<{
    id?: string;
    slug?: string;
    level?: string;
    parent_id?: string | null;
    name_ko?: string;
    name_en?: string;
    leaves?: Array<{
      key?: string;
      published?: boolean;
      weeks_measured?: number;
    }>;
  }>;
}

interface CategoriesApiResponse {
  total?: number;
  categories?: Array<{
    key?: string;
    name_ko?: string;
    name_en?: string;
    level?: number;
    geo_mode?: string;
    questions?: number;
    regional_questions?: number;
    brands?: number;
  }>;
}

interface RankingsApiResponse {
  week_start?: string;
  previous_week?: string | null;
  methodology_version?: string;
  total?: number;
  rankings?: Array<Record<string, unknown>>;
}

interface CitationsApiResponse {
  week_start?: string | null;
  answers?: Array<Record<string, unknown>>;
  types?: Array<Record<string, unknown>>;
  domains?: Array<{
    domain?: string;
    type?: string;
    responses?: number;
    questions?: number;
    models?: number;
    by_model?: Array<Record<string, unknown>>;
    urls?: Array<{ url?: string; title?: string; responses?: number }>;
  }>;
}

interface QuestionResultsApiResponse {
  question?: {
    id?: string;
    slug?: string;
    text?: string;
    region_id?: string | null;
    intent?: string;
  };
  week_start?: string;
  methodology_version?: string;
  models?: Array<{
    model_id?: string;
    name?: string;
    provider?: string;
    weight?: number;
    collection?: string;
  }>;
  responses?: Array<{
    model_id?: string;
    status?: string;
    entities?: Array<Record<string, unknown>>;
    citations?: Array<{ url?: string; domain?: string; title?: string; type?: string }>;
  }>;
  cells_4w?: {
    from_week?: string;
    to_week?: string;
    cells?: Array<Record<string, unknown>>;
  };
}

interface MatrixApiResponse {
  window?: { from_week?: string; to_week?: string };
  surfaces?: Array<{ model_id?: string; name?: string; role?: string; weight?: number }>;
  rows?: Array<Record<string, unknown>>;
}

async function main(): Promise<void> {
  const { apiKey, baseUrl } = resolveConfig();
  if (!apiKey) {
    printMissingKeyGuide();
    process.exit(1);
  }

  let callCount = 0;
  const callLog: Array<{ index: number; endpoint: string; status: number }> = [];

  async function probeGet<T>(endpointWithQuery: string): Promise<ProbeResponse<T>> {
    if (callCount >= MAX_PROBE_CALLS) {
      throw new Error(`Probe call budget exceeded (max ${MAX_PROBE_CALLS}).`);
    }
    callCount += 1;
    const url = `${baseUrl}${endpointWithQuery}`;

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    });

    const headers: Record<string, string> = {};
    for (const name of HEADER_NAMES_TO_INSPECT) {
      const value = res.headers.get(name);
      if (value !== null) {
        headers[name] = value;
      }
    }

    callLog.push({ index: callCount, endpoint: endpointWithQuery, status: res.status });

    const text = await res.text();
    let data: T | null = null;
    try {
      data = text ? (JSON.parse(text) as T) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      return {
        endpoint: endpointWithQuery,
        status: res.status,
        ok: false,
        headers,
        data,
        errorText: text.slice(0, 300),
      };
    }

    return {
      endpoint: endpointWithQuery,
      status: res.status,
      ok: true,
      headers,
      data,
    };
  }

  // Call 1: Latest runs + quota/rate-limit/ETag headers
  const runsRes = await probeGet<RunsApiResponse>("/runs?language=ko&weeks=2");

  // Call 2: Regional index check (Case B detection)
  const regionsRes = await probeGet<RegionsApiResponse>("/regions?language=ko");

  // Call 3: Categories list (Case A detection + sample category selection)
  const categoriesRes = await probeGet<CategoriesApiResponse>(
    "/categories?language=ko&limit=1000",
  );

  const regions = regionsRes.data?.regions ?? [];
  const categories = categoriesRes.data?.categories ?? [];

  // Pick a representative published regional (leaf, region) pair if available
  const preferredLeafHints = ["dental", "skin", "dermat", "academy", "fitness", "pilates"];
  let sampleRegionPair: {
    regionId: string;
    regionSlug: string;
    regionName: string;
    leafKey: string;
    published: boolean;
  } | null = null;

  for (const hint of preferredLeafHints) {
    for (const region of regions) {
      if (!region.slug || !region.id) continue;
      const match = (region.leaves ?? []).find(
        (leaf) =>
          leaf.key &&
          leaf.published === true &&
          leaf.key.toLowerCase().includes(hint),
      );
      if (match?.key) {
        sampleRegionPair = {
          regionId: region.id,
          regionSlug: region.slug,
          regionName: region.name_ko ?? region.slug,
          leafKey: match.key,
          published: true,
        };
        break;
      }
    }
    if (sampleRegionPair) break;
  }

  if (!sampleRegionPair) {
    for (const region of regions) {
      if (!region.slug || !region.id) continue;
      const candidate =
        (region.leaves ?? []).find((leaf) => leaf.key && leaf.published) ??
        (region.leaves ?? []).find((leaf) => Boolean(leaf.key));
      if (candidate?.key) {
        sampleRegionPair = {
          regionId: region.id,
          regionSlug: region.slug,
          regionName: region.name_ko ?? region.slug,
          leafKey: candidate.key,
          published: Boolean(candidate.published),
        };
        break;
      }
    }
  }

  // Pick a sample category key (prefer the regional leaf, else dental, else first category with brands)
  const sampleCategoryKey =
    sampleRegionPair?.leafKey ??
    categories.find((c) => c.key === "services-health-dental")?.key ??
    categories.find((c) => (c.brands ?? 0) > 0 && c.key)?.key ??
    categories[0]?.key ??
    "services-health-dental";

  // Call 4: Sample category rankings (previous_rank / 95% CI check)
  const rankingsRes = await probeGet<RankingsApiResponse>(
    `/categories/${encodeURIComponent(sampleCategoryKey)}/rankings?language=ko&limit=15`,
  );

  // Call 5: Sample category citations (domains, types, URLs, per-surface breakdown)
  const citationsRes = await probeGet<CitationsApiResponse>(
    `/categories/${encodeURIComponent(sampleCategoryKey)}/citations?language=ko&limit=20&urls=3`,
  );

  // Call 6: If Case B regional pair exists, verify single-call regional question results
  // (covers models, per-model rankings, citations, cells_4w, and question text in 1 call).
  // Otherwise, probe national matrix on the sample category.
  let regionalResultRes: ProbeResponse<QuestionResultsApiResponse> | null = null;
  let matrixRes: ProbeResponse<MatrixApiResponse> | null = null;

  if (sampleRegionPair) {
    const regionalSlug = `${sampleRegionPair.leafKey}--${sampleRegionPair.regionSlug}`;
    regionalResultRes = await probeGet<QuestionResultsApiResponse>(
      `/questions/${encodeURIComponent(regionalSlug)}/results?language=ko&region_id=${encodeURIComponent(sampleRegionPair.regionSlug)}`,
    );
  } else {
    matrixRes = await probeGet<MatrixApiResponse>(
      `/categories/${encodeURIComponent(sampleCategoryKey)}/matrix?language=ko&limit=15`,
    );
  }

  // Determine Case A / B / C
  const regionLevelCounts: Record<string, number> = {};
  let totalRegionalPairs = 0;
  let publishedRegionalPairs = 0;
  const distinctRegionalLeaves = new Set<string>();

  for (const region of regions) {
    const level = region.level ?? "unknown";
    regionLevelCounts[level] = (regionLevelCounts[level] ?? 0) + 1;
    for (const leaf of region.leaves ?? []) {
      totalRegionalPairs += 1;
      if (leaf.published) publishedRegionalPairs += 1;
      if (leaf.key) distinctRegionalLeaves.add(leaf.key);
    }
  }

  const categoriesWithRegionalQuestions = categories.filter(
    (c) => (c.regional_questions ?? 0) > 0,
  ).length;
  const regionKeywordMatchesInCategories = categories.filter((c) => {
    const text = `${c.key ?? ""} ${c.name_ko ?? ""}`;
    return /(강남|서초|분당|부산|대구|인천|광주|대전|울산|seoul-|busan-)/i.test(text);
  }).length;

  let detectedCase: "Case A" | "Case B" | "Case C" = "Case C";
  let caseExplanation = "";
  if (regions.length > 0 && totalRegionalPairs > 0) {
    detectedCase = "Case B";
    caseExplanation =
      "`GET /regions?language=ko`에 지역 및 `(leaf, region)` 페어가 제공되며, `GET /questions/{leaf}--{region}/results?language=ko&region_id={region}`로 지역 상권 데이터를 조회합니다.";
  } else if (regionKeywordMatchesInCategories > 0) {
    detectedCase = "Case A";
    caseExplanation =
      "`GET /categories?language=ko` 자체에 지역×업종 카테고리가 직접 포함되어 있습니다.";
  } else {
    detectedCase = "Case C";
    caseExplanation =
      "공개 API v2 응답에서 지역 지수(`/regions` 및 지역 카테고리)가 확인되지 않았습니다. 브랜드 모드(`mode: 'brand'`) 전환을 검토하세요.";
  }

  // Analyze rankings, citations, and regional/matrix response fields
  const firstRankingRow = rankingsRes.data?.rankings?.[0];
  const hasPreviousRankField =
    firstRankingRow !== undefined && "previous_rank" in firstRankingRow;
  const nonNullPreviousRankCount = (rankingsRes.data?.rankings ?? []).filter(
    (r) => r.previous_rank !== null && r.previous_rank !== undefined,
  ).length;

  const ciFieldsInRankings = collectMatchingKeys(rankingsRes.data, CI_KEY_PATTERNS);
  const ciFieldsInCall6 = collectMatchingKeys(
    regionalResultRes?.data ?? matrixRes?.data,
    CI_KEY_PATTERNS,
  );
  const allCiFields = [...new Set([...ciFieldsInRankings, ...ciFieldsInCall6])];

  const firstCitationDomain = citationsRes.data?.domains?.[0];
  const hasCitationUrls = (citationsRes.data?.domains ?? []).some(
    (d) => (d.urls?.length ?? 0) > 0,
  );

  const lastHeaders =
    regionalResultRes?.headers ??
    matrixRes?.headers ??
    citationsRes.headers ??
    runsRes.headers;

  const lines: string[] = [
    "# GenRank API v2 Gate 0 실측 리포트",
    "",
    `- **Base URL:** \`${baseUrl}\``,
    `- **총 API 호출 수:** ${callCount} / ${MAX_PROBE_CALLS}`,
    `- **로컬 지역 지수 판별 결과:** **${detectedCase}**`,
    `  - ${caseExplanation}`,
    "",
    "## 1. 호출 내역",
    "| # | Endpoint | HTTP Status |",
    "|---|---|---|",
    ...callLog.map((c) => `| ${c.index} | \`${c.endpoint}\` | ${c.status} |`),
    "",
    "## 2. 최신 회차(`/runs`) 및 카테고리/지역 구조",
  ];

  const latestRun = runsRes.data?.runs?.[0];
  if (runsRes.ok && latestRun) {
    lines.push(
      `- 최신 회차: \`week_start=${latestRun.week_start ?? "n/a"}\`, \`status=${latestRun.status ?? "n/a"}\`, \`scope=${latestRun.scope ?? "n/a"}\`, \`questions=${latestRun.questions_completed ?? 0}/${latestRun.questions_total ?? 0}\``,
    );
  } else {
    lines.push(`- \`/runs\` 조회 실패 (HTTP ${runsRes.status}): ${runsRes.errorText ?? "응답 없음"}`);
  }

  lines.push(
    `- \`/regions\`: 총 **${regions.length}개 지역** (레벨 분포: ${JSON.stringify(regionLevelCounts)}), 총 \`(leaf, region)\` 페어 **${totalRegionalPairs}개** (공개 \`published: true\` **${publishedRegionalPairs}개**, 고유 업종 리프 **${distinctRegionalLeaves.size}개**)`,
    `- \`/categories\`: 총 **${categoriesRes.data?.total ?? categories.length}개 카테고리**, \`regional_questions > 0\` **${categoriesWithRegionalQuestions}개**, 카테고리명 지역 키워드 매칭 **${regionKeywordMatchesInCategories}개**`,
    "",
    `## 3. 표본 스키마 검증 (표본 카테고리: \`${sampleCategoryKey}\`)`,
    `- **95% CI 필드 존재 여부:** ${allCiFields.length > 0 ? `발견 (${allCiFields.join(", ")})` : "**미제공** -> 공략 기회 지수 선두 경합도 폴백 수식(\`rate_gap_fallback\`) 적용"}`,
    `- **전주 대비 델타(\`previous_rank\`) 여부:** ${hasPreviousRankField ? `제공됨 (상위 15개 중 non-null ${nonNullPreviousRankCount}건, \`previous_week=${rankingsRes.data?.previous_week ?? "null"}\`)` : "미제공 -> 변동·분산도 단독 폴백(\`model_leader_dispersion_only\`) 적용"}`,
    `- \`/rankings\` 최상위 키: \`${extractKeys(rankingsRes.data).join(", ") || "n/a"}\``,
    `- \`/rankings\` 행 키: \`${extractKeys(firstRankingRow).join(", ") || "n/a"}\``,
    `- \`/citations\` 도메인 수: ${citationsRes.data?.domains?.length ?? 0}개, URL 목록 포함 여부: **${hasCitationUrls ? "예" : "아니오"}**`,
    `- \`/citations\` 도메인 행 키: \`${extractKeys(firstCitationDomain).join(", ") || "n/a"}\``,
    `- \`/citations\` 표본 도메인(상위 3): ${(citationsRes.data?.domains ?? []).slice(0, 3).map((d) => `\`${d.domain}\`(${d.type ?? "?"}, ${d.responses ?? 0})`).join(", ") || "없음"}`,
  );

  if (regionalResultRes) {
    const models = regionalResultRes.data?.models ?? [];
    const responses = regionalResultRes.data?.responses ?? [];
    const cells = regionalResultRes.data?.cells_4w?.cells ?? [];
    const totalRegionalCitations = responses.reduce(
      (sum, r) => sum + (r.citations?.length ?? 0),
      0,
    );
    lines.push(
      `- **로컬 단일 호출 실측 (\`${sampleRegionPair?.leafKey}--${sampleRegionPair?.regionSlug}\`, HTTP ${regionalResultRes.status}):**`,
      `  - 대표 질문: ${regionalResultRes.data?.question?.text ?? "n/a"}`,
      `  - 활성 모델 패널(${models.length}개): ${models.map((m) => `\`${m.model_id}\`(w=${m.weight ?? "?"})`).join(", ") || "없음"}`,
      `  - 모델별 응답 수: ${responses.length}개, 응답 내 인용 합계: ${totalRegionalCitations}건, \`cells_4w\` 셀 수: ${cells.length}개`,
      `  - **1개 로컬 상권 진단에 필요한 최소 호출 수:** ${regionalResultRes.ok && responses.length > 0 ? "**1회** (`/questions/{leaf}--{region}/results` 단일 호출에 모델별 순위·인용·4주 집계 포함; 전주 히스토리 추가 시 +1회)" : "확인 필요 (응답 비어 있음 또는 오류)"}`,
    );
  } else if (matrixRes) {
    const surfaces = matrixRes.data?.surfaces ?? [];
    lines.push(
      `- **전국 매트릭스 실측 (\`/categories/${sampleCategoryKey}/matrix\`, HTTP ${matrixRes.status}):**`,
      `  - 활성 서피스(${surfaces.length}개): ${surfaces.map((s) => `\`${s.model_id}\`(w=${s.weight ?? "?"})`).join(", ") || "없음"}`,
      `  - 행 수: ${matrixRes.data?.rows?.length ?? 0}개`,
      `  - **1개 전국 카테고리 진단에 필요한 최소 호출 수:** 3~4회 (\`rankings\`, \`matrix\`, \`citations\`, \`questions\`)`,
    );
  }

  lines.push(
    "",
    "## 4. 응답 헤더 (캐시·쿼터·레이트리밋)",
    "| Header | Value |",
    "|---|---|",
    ...HEADER_NAMES_TO_INSPECT.map(
      (h) => `| \`${h}\` | ${lastHeaders[h] ? `\`${lastHeaders[h]}\`` : "_미포함_"} |`,
    ),
    "",
    "> Source: GenRank.com API v2 (원시 JSON 응답은 파일로 저장하지 않았습니다.)",
  );

  console.log(lines.join("\n"));

  const allFailed = callLog.every((c) => c.status >= 400);
  if (allFailed) {
    process.exit(1);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[Gate 0 프로브 오류] ${message}`);
  process.exit(1);
});

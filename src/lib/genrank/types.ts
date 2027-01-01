export type ModelGroup = "global" | "domestic";

export interface AiModelSurface {
  modelId: string;
  name: string;
  provider?: string;
  group?: ModelGroup;
  weight?: number;
  collection?: "api" | "serp";
}

/**
 * 95% confidence interval expressed in percentage points (0..100).
 */
export interface ConfidenceInterval {
  lower: number;
  upper: number;
  level?: number;
}

export interface RankedEntity {
  id: string;
  slug?: string;
  name: string;
  rank: number;
  /** Raw or weighted score (comparable within a single category/region and week). */
  score?: number;
  /** Inclusion/recommendation rate in percentage points (0..100). */
  inclusionRatePct?: number;
  /** Normalized share in 0..1 when available. */
  share?: number;
  /** Optional 95% confidence interval in percentage points (0..100). */
  ci95?: ConfidenceInterval | null;
  /** Previous edition rank when available. */
  previousRank?: number | null;
  /** Signed rank change (positive means improved rank, e.g. previousRank - rank). */
  rankDelta?: number | null;
}

export interface ModelRankingEntry {
  id: string;
  slug?: string;
  name: string;
  rank: number;
  mentions?: number;
  trials?: number;
  inclusionRatePct?: number;
}

export interface ModelRankingSnapshot {
  model: AiModelSurface;
  rankings: ModelRankingEntry[];
}

export type CitationChannel =
  | "naver_blog"
  | "naver_place"
  | "naver_cafe"
  | "daangn"
  | "youtube"
  | "external_blog"
  | "vertical_media"
  | "official_other";

export interface CitationEntry {
  domain: string;
  url?: string;
  title?: string;
  count: number;
  /** Optional source type returned by GenRank API v2 (e.g. media, directory, portal). */
  apiType?: string;
}

export interface CitationDomainCount {
  domain: string;
  count: number;
}

export interface CitedUrlSummary {
  url: string;
  domain: string;
  title: string;
  count: number;
  channel: CitationChannel;
}

export interface CitationChannelSummary {
  channel: CitationChannel;
  labelKo: string;
  count: number;
  /** Percentage share (0..100). */
  sharePct: number;
  topDomains: CitationDomainCount[];
}

export interface CitationAggregation {
  totalCount: number;
  channels: CitationChannelSummary[];
  shareByChannel: Record<CitationChannel, number>;
  topChannels: CitationChannelSummary[];
}

export interface RepresentativeQuestion {
  slug?: string;
  text: string;
  intent?: "best" | "compare" | "choose" | "transactional" | string;
  regionId?: string | null;
}

export type DivergenceMethod =
  | "group_weighted_jaccard"
  | "pairwise_model_fallback"
  | "insufficient_models";

export type DivergenceLevel = "high" | "medium" | "low";

export interface DivergenceResult {
  /** 0..100 (higher means stronger divergence / blind spot). */
  score: number;
  /** 0..1 weighted Jaccard similarity before inversion. */
  similarity: number;
  level: DivergenceLevel;
  labelKo: string;
  method: DivergenceMethod;
  /** Transparent UI badge when fallback formula is applied. */
  badgeText: string | null;
  globalTop5: ModelRankingEntry[];
  domesticTop5: ModelRankingEntry[];
  comparedModelCount: number;
}

export type OpportunityGrade = "S" | "A" | "B" | "C";

export type CiOverlapMethod = "ci95_overlap" | "rate_gap_fallback";

export type VolatilityMethod =
  | "rank_delta_and_dispersion"
  | "model_leader_dispersion_only";

export interface OpportunityFormulaMeta {
  ciOverlapMethod: CiOverlapMethod;
  volatilityMethod: VolatilityMethod;
  fragmentationMethod: "top3_share_ratio";
  notes: string[];
}

export interface OpportunityComponents {
  /** 0..100 (weight: 40%) */
  ciOverlapScore: number;
  /** 0..100 (weight: 35%) */
  volatilityScore: number;
  /** 0..100 (weight: 25%) */
  fragmentationScore: number;
}

export interface OpportunityResult {
  /** 0..100 */
  score: number;
  grade: OpportunityGrade;
  components: OpportunityComponents;
  formulaMeta: OpportunityFormulaMeta;
}

export type PrescriptionMode = "local" | "brand";

export type PrescriptionPriority = "urgent" | "opportunity" | "expand" | "defense";

export type PrescriptionRuleId =
  | "R1"
  | "R2"
  | "R3"
  | "R4"
  | "R5"
  | "R6"
  | "FALLBACK_CHANNEL"
  | "FALLBACK_QUESTION"
  | "FALLBACK_BASELINE";

export interface Prescription {
  id: string;
  ruleId: PrescriptionRuleId;
  priority: PrescriptionPriority;
  badgeKo: string;
  title: string;
  rationale: string;
  actions: string[];
  exampleQuestions: string[];
  relatedChannel?: CitationChannel;
  isFallback: boolean;
}

export interface DiagnosisResult {
  diagnosisKey?: string;
  categoryKey: string;
  categoryName: string;
  regionId?: string | null;
  regionSlug?: string | null;
  regionName?: string | null;
  mode: PrescriptionMode;
  runId: string;
  weekStart: string;
  windowFromWeek?: string | null;
  windowToWeek?: string | null;
  methodologyVersion?: string;
  questionText?: string;
  rankings: RankedEntity[];
  modelSnapshots: ModelRankingSnapshot[];
  divergence: DivergenceResult;
  opportunity: OpportunityResult;
  citations: CitationAggregation;
  topCitedUrls?: CitedUrlSummary[];
  questions: RepresentativeQuestion[];
  prescriptions: Prescription[];
  formulaNotes: string[];
}

// ============================================================================
// GenRank API v2 Raw Response Shapes (Verified via Gate 0, API v2.13.1)
// ============================================================================

export interface GenRankMetaRaw {
  generated_at?: string;
  methodology_version?: string;
  [key: string]: unknown;
}

export interface GenRankRunRaw {
  id: string;
  week_start: string;
  scope: "national" | "regional" | string;
  language: string | null;
  trigger_type?: string;
  status: "running" | "completed" | "failed" | string;
  questions_total?: number;
  questions_completed?: number;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface GenRankRunsResponseRaw {
  meta?: GenRankMetaRaw;
  runs: GenRankRunRaw[];
}

export interface GenRankRegionLeafRaw {
  key: string;
  published: boolean;
  weeks_measured: number;
}

export interface GenRankRegionRaw {
  id: string;
  slug: string;
  level: "sido" | "sigungu" | "district" | string;
  parent_id: string | null;
  name_ko: string;
  name_en?: string;
  name_ja?: string | null;
  aliases?: string[];
  leaves: GenRankRegionLeafRaw[];
}

export interface GenRankRegionsResponseRaw {
  meta?: GenRankMetaRaw;
  regions: GenRankRegionRaw[];
}

export interface GenRankCategoryRaw {
  key: string;
  name_ko: string;
  name_en?: string;
  name_ja?: string | null;
  level: number;
  geo_mode?: "city" | "metro" | "country" | string | null;
  parent_key?: string | null;
  questions?: number;
  regional_questions?: number;
  brands?: number;
}

export interface GenRankCategoriesResponseRaw {
  meta?: GenRankMetaRaw;
  total: number;
  categories: GenRankCategoryRaw[];
}

export interface GenRankModelRaw {
  model_id: string;
  name: string;
  provider?: string;
  weight?: number;
  web_search?: boolean;
  collection?: "api" | "serp" | string;
}

export interface GenRankResponseEntityRaw {
  id: string;
  slug?: string;
  name: string;
  rank: number;
  role?: string;
}

export interface GenRankResponseCitationRaw {
  url: string;
  domain: string;
  title?: string | null;
  type?: string | null;
}

export interface GenRankModelResponseRaw {
  model_id: string;
  measured_at?: string;
  week_start?: string;
  route?: string;
  status: "ok" | "empty" | "failed" | string;
  response_text?: string;
  entities: GenRankResponseEntityRaw[];
  citations: GenRankResponseCitationRaw[];
}

export interface GenRankCell4wRaw {
  entity_id: string;
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited?: number | null;
}

export interface GenRankEntityRefRaw {
  id: string;
  slug?: string;
  name: string;
}

export interface GenRankQuestionResultsResponseRaw {
  meta?: GenRankMetaRaw;
  question: {
    id: string;
    slug: string;
    text: string;
    status: string;
    replaced_by?: string | null;
    region_id?: string | null;
    intent?: string;
    topic?: string | null;
    categories?: string[];
  };
  week_start: string;
  methodology_version?: string;
  models: GenRankModelRaw[];
  responses: GenRankModelResponseRaw[];
  cells_4w?: {
    from_week: string;
    to_week: string;
    cells: GenRankCell4wRaw[];
  } | null;
  entities?: GenRankEntityRefRaw[];
}

export interface GenRankBulkQuestionResultsResponseRaw {
  meta?: GenRankMetaRaw;
  results: GenRankQuestionResultsResponseRaw[];
  missing?: string[];
  unchanged?: string[];
}

// ============================================================================
// Quota, Cache, Geo & API Route Contract Types
// ============================================================================

export type CacheStatus = "live" | "cached" | "stale_fallback" | "quota_guarded";

export interface QuotaSnapshot {
  rateLimitLimit: number | null;
  rateLimitRemaining: number | null;
  rateLimitReset: number | null;
  dailyLimit: number | null;
  dailyRemaining: number | null;
  monthlyLimit: number | null;
  monthlyRemaining: number | null;
  staleAt: string | null;
  updatedAt: string | null;
  safetyThreshold: number;
  isLowQuota: boolean;
}

export type KoreaMacroRegion =
  | "seoul"
  | "gyeonggi_incheon"
  | "chungcheong"
  | "gangwon"
  | "yeongnam"
  | "honam"
  | "jeju";

export interface KoreaRegionMeta {
  slug: string;
  id: string;
  nameKo: string;
  shortNameKo: string;
  level: "sido" | "sigungu";
  macroRegion: KoreaMacroRegion;
  macroRegionLabelKo: string;
  /** KOSTAT 2-digit province code (e.g. "11" for Seoul, "21" for Busan). */
  provinceCode: string;
  /** Real WGS84 latitude (degrees North). */
  lat: number;
  /** Real WGS84 longitude (degrees East). */
  lng: number;
  /** Normalized SVG map x coordinate (0..100, derived from WGS84 projection). */
  x: number;
  /** Normalized SVG map y coordinate (0..100, derived from WGS84 projection). */
  y: number;
  isFeatured: boolean;
}

export interface FeaturedIndustryMeta {
  key: string;
  nameKo: string;
  shortNameKo: string;
  descriptionKo: string;
  publishedRegionCount?: number;
}

export interface RegionOverviewItem {
  diagnosisKey: string;
  industryKey: string;
  industryName: string;
  regionSlug: string;
  regionId: string;
  regionName: string;
  shortRegionName: string;
  macroRegion: KoreaMacroRegion;
  macroRegionLabelKo: string;
  provinceCode: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  weekStart: string;
  divergenceScore: number;
  divergenceLevel: DivergenceLevel;
  divergenceLabelKo: string;
  opportunityScore: number;
  opportunityGrade: OpportunityGrade;
  globalLeader: string | null;
  domesticLeader: string | null;
  topCitationChannel: CitationChannel | null;
  topCitationChannelLabelKo: string | null;
  topCitationSharePct: number;
  totalEntities: number;
}

export interface MetaApiResponse {
  runId: string | null;
  weekStart: string | null;
  runStatus: string | null;
  methodologyVersion: string | null;
  activeRegionCount: number;
  totalRegionalPairs: number;
  featuredIndustries: FeaturedIndustryMeta[];
  availableIndustries: Array<{
    key: string;
    nameKo: string;
    regionCount: number;
  }>;
  regions: Array<
    KoreaRegionMeta & {
      publishedLeafCount: number;
      availableLeaves: string[];
    }
  >;
  quota: QuotaSnapshot;
  cacheStatus: CacheStatus;
  notice: string | null;
  attribution: "Source: GenRank.com";
}

export interface OverviewApiResponse {
  industry: FeaturedIndustryMeta;
  weekStart: string | null;
  methodologyVersion: string | null;
  sampleSize: number;
  totalAvailableRegions: number;
  items: RegionOverviewItem[];
  topDivergence: RegionOverviewItem[];
  topOpportunity: RegionOverviewItem[];
  quota: QuotaSnapshot;
  cacheStatus: CacheStatus;
  notice: string | null;
  attribution: "Source: GenRank.com";
}

export interface DiagnoseApiResponse {
  diagnosis: DiagnosisResult;
  region: KoreaRegionMeta | null;
  otherIndustriesInRegion: Array<{
    key: string;
    nameKo: string;
    diagnosisKey: string;
  }>;
  quota: QuotaSnapshot;
  cacheStatus: CacheStatus;
  notice: string | null;
  attribution: "Source: GenRank.com";
}

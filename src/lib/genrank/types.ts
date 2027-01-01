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
  /** Raw GenRank unbounded weighted score (comparable within a single category/week). */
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
  categoryKey: string;
  categoryName: string;
  regionId?: string | null;
  regionName?: string | null;
  mode: PrescriptionMode;
  runId: string;
  weekStart: string;
  methodologyVersion?: string;
  rankings: RankedEntity[];
  modelSnapshots: ModelRankingSnapshot[];
  divergence: DivergenceResult;
  opportunity: OpportunityResult;
  citations: CitationAggregation;
  questions: RepresentativeQuestion[];
  prescriptions: Prescription[];
  formulaNotes: string[];
}

# 동네AI처방 (Local GEO Radar)

**GenRank.com API v2** 실측 데이터를 기반으로 전국 75개 지역 로컬 상권의 **해외 AI vs 네이버 AI 추천 격차(AI 맹점 지수)**, **공략 기회 지수**, **결정론적 GEO 실행 처방전**, **1페이지 A4 영업·진단 리포트**를 제공하는 웹 애플리케이션입니다.

> **Source: GenRank.com** — AI 맹점 지수, 공략 기회 지수, 결정론적 GEO 처방전은 GenRank API v2 실측 데이터를 바탕으로 동네AI처방(DevLuce)이 독자 산출한 파생 지표입니다.

---

## 주요 구현 기능 (4개 화면)

1. **`/` — 우리 동네 AI 맹점 지도 (메인 허브)**
   - 대표 8개 로컬 업종(치과, 피부과, 헬스장, 요가·필라테스, 미용실, 영어학원, 한의원, 카페·베이커리) 전환
   - 외부 지도 SDK 없는 자체 경량 한국 SVG 지도(서울·수도권 확대 인셋 포함) + 리스트 뷰 전환
   - 색상 기준 토글(`AI 맹점 지수` / `공략 기회 지수`) 및 핀 클릭 시 선택 상권 3초 요약 카드 즉시 갱신
   - 전국 75개 지역 × 91개 실존 업종 통합 검색(클라이언트 즉시 필터링, 추가 API 호출 0회)
   - 주요 분석 상권 기준 AI 맹점 TOP 5 · 빈틈 상권 TOP 5 (항상 `sampleSize` / `totalAvailableRegions` 표본 범위 명시)

2. **`/diagnose/[categoryKey]` — 상권 상세 진단 & 결정론적 GEO 처방전**
   - 진단 키 형식: `{leafKey}--{regionSlug}` (예: `services-health-dental--seoul-gangnam`)
   - 3대 핵심 지표 카드(AI 맹점 지수, 공략 기회 지수 하위 3지표 분해, 핵심 인용 채널 TOP 3)
   - 해외 AI 4개(`GPT-6 Luna`, `Claude Haiku 5.5`, `Google AI Overviews`, `Gemini 3.5 Flash-Lite`) vs 국내 네이버 AI 2개(`네이버 AI 브리핑`, `네이버 AI탭`) 추천 매트릭스 + 내 상호명 하이라이트 검색(미노출 시 안내 배너)
   - 인용 출처 채널 분포 차트, 실제 AI 인용 URL 목록, 외부 LLM 없이 실측 데이터·규칙 엔진(R1~R6)으로 생성한 GEO 처방 3~5개

3. **`/report/[categoryKey]` — 1페이지 A4 인쇄/PDF 진단 리포트**
   - 발행처/대행사명(`?agency=`)·타깃 상호명(`?target=`) URL 쿼리 동기화(DB 불필요)
   - `@page { size: A4 portrait; }` 및 `@media print` 최적화로 A4 세로 1장 PDF 저장·인쇄 및 링크 공유 지원
   - 해외 AI TOP 5 vs 네이버 AI TOP 5 비교표, 인용 채널 비중 차트, 30일 GEO 실행 체크리스트 3개

4. **`/methodology` — 지표 산출 근거 & 데이터 투명성 안내**
   - AI 맹점 지수(순위 역가중치 `w_r = 6 - r` 가중 Jaccard 비유사도 및 국내 그룹 부재 시 Pairwise 폴백)
   - 공략 기회 지수(선두 경합도 40% + 95% CI 미제공 폴백, 변동·분산도 35% + 로컬 모델 1위 분산도 단독 폴백, 비독점도 25%, S/A/B/C 등급)
   - 도메인 채널 분류기(8개 채널) 및 R1~R6 처방 규칙, 표본 범위, 24시간 런타임 캐싱 및 서버리스 최선형(Best-Effort) 쿼터 가드 한계 공개

---

## 기술 스택 & 아키텍처

- **Framework:** Next.js 15 (App Router, TypeScript `strict: true`)
- **Styling:** Tailwind CSS v4 (라이트 모드 고대비, `@media print` A4 최적화)
- **Testing:** Vitest (순수 지표·분류기·처방 엔진·어댑터·캐시 가드·지역 좌표 35개 단위 테스트)
- **External Infra:** 없음 — 외부 DB·Redis·유료 지도 SDK·외부 LLM API 없이 **`GENRANK_API_KEY` 환경변수 1개**만으로 실행·배포 가능
- **API Route Handlers:**
  - `GET /api/meta`: 최신 완료 회차, 75개 활성 지역·업종 목록, 쿼터 상태 (6시간 캐시)
  - `GET /api/overview?industry={leafKey}&limit={1..15}`: 선택 업종 대표 상권 벌크 1회 조회 및 요약 (24시간 캐시, 일 100회 이하 한도 감지 시 자동 8곳 축소)
  - `GET /api/diagnose/[key]`: 단일 상권 통합 진단·처방전 (24시간 캐시, 1회 API 호출)

---

## 로컬 실행 방법

### 1. 환경변수 설정
```bash
cp .env.example .env.local
```
[GenRank.com API Key 페이지](https://www.genrank.com/api-key)에서 키(`grk_...`)를 발급받아 `.env.local`에 입력합니다.

```env
GENRANK_API_KEY=<발급받은_키>
```

### 2. 의존성 설치 및 개발 서버 실행
```bash
npm install
npm run dev
```
브라우저에서 `http://localhost:3000`으로 접속합니다.

### 3. Gate 0 API 프로브 및 전체 검증 명령
```bash
# 실제 GenRank API v2 스키마·헤더·쿼터 실측 (최대 6회 호출, 원시 JSON 미저장)
npm run probe:genrank

# 전체 로컬 검증 (typecheck + lint + test + build)
npm run check
```

---

## Vercel 배포

1. GitHub 저장소를 Vercel 프로젝트로 연결합니다.
2. Environment Variables에 `GENRANK_API_KEY` 1개만 등록합니다(서버 전용, `NEXT_PUBLIC_` 접두사 금지).
3. 기본 Next.js 빌드 설정(`npm run build`)으로 배포합니다.

---

## 데이터 출처 및 운영 정보

- **Data Source:** `Source: GenRank.com` (GenRank API v2)
- **Map Geometry Source:** 통계청(KOSTAT) 2018 센서스용 행정구역 경계 (`southkorea/southkorea-maps` 공개 데이터 기반 경량 정적 SVG 내장, 외부 지도 API 키·런타임 외부 요청 없음)
- 원시 API JSON 응답 덤프를 저장소에 포함하지 않으며, 모든 데이터는 서버 런타임에서 `GENRANK_API_KEY`로 실시간 조회 후 런타임 캐시로만 유지됩니다.
- **Maintainer:** DevLuce

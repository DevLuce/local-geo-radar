# AI상권레이더 (Local AI Radar)

**Live Demo:** [https://local-geo-radar.vercel.app](https://local-geo-radar.vercel.app)

**GenRank.com API v2** 실측 데이터를 바탕으로 전국 75개 지역 로컬 상권의 **해외 AI vs 네이버 AI 추천 차이(AI 맹점 지수)**, **공략 기회 점수**, **맞춤 AI 노출 실행 전략(규칙 기반 GEO)**, **1페이지 A4 진단 리포트**를 제공하는 웹 서비스입니다.

> **출처: GenRank.com** (`Source: GenRank.com`) — AI 추천 차이(맹점 지수), 공략 기회 점수, 맞춤 실행 전략은 GenRank API v2 실측 데이터를 바탕으로 AI상권레이더(DevLuce)가 자체 계산한 파생 지표입니다.

---

## 주요 구현 기능 (4개 화면)

1. **`/` — 3초 내 가게 진단 바 & 전국 AI 추천 지도 (메인 허브)**
   - 최상단 **3초 내 가게 진단 바**: 전국 75개 지역(권역별 정렬) → 선택한 동네의 실존 업종 자동 필터링 → 우리 가게 이름(선택) 입력 → `/diagnose/{leaf}--{region}?shop=...` 즉시 이동 + 1클릭 체험 예시 칩 3종
   - 외부 지도 SDK 없는 자체 경량 한국 행정구역 SVG 지도(통계청 KOSTAT 2018 경계 기반 전국 17개 시·도 + 서울 25구·수도권 확대 지도) + 리스트 뷰 전환
   - 대표 8개 로컬 업종(치과, 피부과, 헬스장, 요가·필라테스, 미용실, 영어학원, 한의원, 카페·베이커리) 전환, 색상 기준 토글(`AI 추천 차이` / `공략 기회 점수`) 및 선택 상권 요약 카드
   - 주요 상권 기준 추천 차이 TOP 5 · 빈틈 상권 TOP 5 (항상 `sampleSize` / `totalAvailableRegions` 비교 범위 명시)

2. **`/diagnose/[categoryKey]` — 결론 우선 상권 상세 진단 & 바로 실행할 AI 노출 전략**
   - 진단 키 형식: `{leafKey}--{regionSlug}` (예: `services-health-dental--seoul-gangnam`, 선택 `?shop=가게명` 양방향 동기화 및 리포트 `?target=` 자동 연동)
   - **최상단 결론 섹션**: 입력한 가게의 해외 AI(4곳 중 N곳) vs 네이버 AI(2곳 중 N곳) 실측 노출 결과(또는 미노출 안내) + **지금 가장 먼저 할 일(1순위)** 즉시 제시
   - 외부 LLM 없이 실측 데이터·규칙 엔진(R1~R6)으로 생성한 우선 과제 3~5건 → 해외 AI 4곳 vs 네이버 AI 2곳 추천 비교표(내 가게 행 강조) → 상권 핵심 지표 3가지·참고 출처 채널·실제 참고 웹페이지 목록 순서로 구성

3. **`/report/[categoryKey]` — 1페이지 A4 인쇄/PDF 진단 리포트**
   - 작성자·대행사명(`?agency=`)과 진단할 가게 이름(`?target=`)을 URL 쿼리로 동기화(DB 불필요)
   - `@page { size: A4 portrait; }` 및 `@media print` 최적화로 A4 세로 1장 PDF 저장·인쇄 및 링크 공유 지원
   - 해외 AI TOP 5 vs 네이버 AI TOP 5 비교표, 참고 출처 비중 차트, 앞으로 30일 바로 실행할 체크리스트 3가지

4. **`/methodology` — 점수 계산 방법과 데이터 투명성 안내**
   - 일반 사용자·동네 사장님을 위한 **30초 만에 이해하는 쉬운 설명**
   - 전문가·심사위원용 정확한 수식: AI 추천 차이(순위 역가중치 `w_r = 6 - r` 가중 Jaccard 비유사도 및 국내 그룹 부재 시 Pairwise 폴백), 공략 기회 점수(1~2위 격차 40% + 95% CI 미제공 폴백, AI별 1위 엇갈림 35%, 상위 쏠림이 적은 정도 25%, S/A/B/C 등급)
   - 도메인 채널 분류기(8개 채널) 및 R1~R6 실행 전략 규칙, 표본 범위, 24시간 런타임 캐싱 및 서버리스 최선형(Best-Effort) 호출 보호 한계 공개

---

## 기술 스택 & 아키텍처

- **Framework:** Next.js 15 (App Router, TypeScript `strict: true`)
- **Styling:** Tailwind CSS v4 (라이트 모드 고대비, `@media print` A4 최적화)
- **Testing:** Vitest (순수 지표·분류기·실행 전략·가게 노출 분석·어댑터·캐시 가드·지역 좌표 41개 단위 테스트)
- **External Infra:** 없음 — 외부 DB·Redis·유료 지도 SDK·외부 LLM API 없이 **`GENRANK_API_KEY` 환경변수 1개**만으로 실행·배포 가능
- **API Route Handlers:**
  - `GET /api/meta`: 최신 완료 회차, 75개 활성 지역·업종 목록, 쿼터 상태 (6시간 캐시)
  - `GET /api/overview?industry={leafKey}&limit={1..15}`: 선택 업종 대표 상권 벌크 1회 조회 및 요약 (24시간 캐시, 일 100회 이하 한도 감지 시 자동 8곳 축소)
  - `GET /api/diagnose/[key]`: 단일 상권 통합 진단 및 실행 전략 (24시간 캐시, 1회 API 호출)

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

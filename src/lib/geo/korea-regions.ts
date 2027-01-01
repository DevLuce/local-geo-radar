import type {
  FeaturedIndustryMeta,
  GenRankRegionRaw,
  KoreaMacroRegion,
  KoreaRegionMeta,
} from "@/lib/genrank/types";
import {
  NATIONAL_MAP_VIEWBOX,
  projectNational,
} from "@/lib/geo/korea-map-paths";

export const MACRO_REGION_LABELS: Record<KoreaMacroRegion, string> = {
  seoul: "서울",
  gyeonggi_incheon: "경기·인천",
  chungcheong: "충청",
  gangwon: "강원",
  yeongnam: "영남",
  honam: "호남",
  jeju: "제주",
};

/**
 * Verified real GenRank API v2 regional leaf industries (`language=ko`).
 * Every key below was confirmed via Gate 0 `GET /regions?language=ko`.
 */
export const FEATURED_INDUSTRIES: readonly FeaturedIndustryMeta[] = [
  {
    key: "services-health-dental",
    nameKo: "치과",
    shortNameKo: "치과",
    descriptionKo: "임플란트·교정·신경치료 등 로컬 치과 추천 AI 맹점 분석",
  },
  {
    key: "services-health-dermatology",
    nameKo: "피부과",
    shortNameKo: "피부과",
    descriptionKo: "피부질환·시술 전문 로컬 피부과 추천 편차 분석",
  },
  {
    key: "services-fitness-gyms",
    nameKo: "헬스장",
    shortNameKo: "헬스장",
    descriptionKo: "지역 피트니스·헬스장 AI 추천 경쟁도 분석",
  },
  {
    key: "services-fitness-yoga",
    nameKo: "요가 및 필라테스 스튜디오",
    shortNameKo: "요가·필라테스",
    descriptionKo: "지역 요가·필라테스 스튜디오 AI 인용 채널 분석",
  },
  {
    key: "services-beauty-hair",
    nameKo: "미용실",
    shortNameKo: "미용실",
    descriptionKo: "지역 헤어살롱·미용실 해외/국내 AI 추천 비교",
  },
  {
    key: "services-education-english",
    nameKo: "영어학원",
    shortNameKo: "영어학원",
    descriptionKo: "지역 영어학원 AI 추천 및 학부모 탐색 질문 분석",
  },
  {
    key: "services-health-oriental",
    nameKo: "한의원",
    shortNameKo: "한의원",
    descriptionKo: "지역 한의원 AI 추천 편차 및 인용 출처 분석",
  },
  {
    key: "places-cafes",
    nameKo: "카페 및 베이커리",
    shortNameKo: "카페·베이커리",
    descriptionKo: "전국 75개 전 지역 커버 카페·베이커리 AI 추천 분석",
  },
] as const;

export const DEFAULT_INDUSTRY_KEY = "services-health-dental";

/**
 * Geographically balanced representative 15 regions across all 7 macro-regions
 * (all confirmed active in Gate 0 `GET /regions?language=ko`).
 */
export const FEATURED_OVERVIEW_REGION_SLUGS: readonly string[] = [
  "seoul-gangnam",
  "seoul-seocho",
  "seoul-songpa",
  "seoul-mapo",
  "gg-bundang",
  "gg-suwon",
  "gg-ilsan",
  "incheon-songdo",
  "daejeon",
  "cheongju",
  "chuncheon",
  "busan",
  "daegu",
  "gwangju",
  "jeju",
] as const;

const FEATURED_SLUG_SET = new Set<string>(FEATURED_OVERVIEW_REGION_SLUGS);

interface RegionGeoEntry {
  slug: string;
  id: string;
  nameKo: string;
  shortNameKo: string;
  level: "sido" | "sigungu";
  macroRegion: KoreaMacroRegion;
  provinceCode: string;
  lat: number;
  lng: number;
}

/**
 * All 75 active Korean local-index regions verified from Gate 0 `GET /regions?language=ko`
 * with real WGS84 (lat, lng) coordinates matched to KOSTAT 2018 administrative boundaries.
 */
const RAW_KOREA_REGIONS: readonly RegionGeoEntry[] = [
  // === Seoul (25 sigungu — exact KOSTAT 2018 district centroids) ===
  { slug: "seoul-gangnam", id: "befffe4d-52bd-4197-83cc-1cb24b6e9884", nameKo: "서울 강남구", shortNameKo: "강남", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.4967, lng: 127.0629 },
  { slug: "seoul-seocho", id: "e6521077-541d-4c05-985e-d0b6d1344fde", nameKo: "서울 서초구", shortNameKo: "서초", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.4733, lng: 127.0313 },
  { slug: "seoul-songpa", id: "6de925de-7fe8-4838-8f09-c8e72fa4ff8c", nameKo: "서울 송파구", shortNameKo: "송파", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5056, lng: 127.1153 },
  { slug: "seoul-mapo", id: "47d34a0d-8db3-448d-a14a-1fb31ccc0137", nameKo: "서울 마포구", shortNameKo: "마포", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5593, lng: 126.9083 },
  { slug: "seoul-yongsan", id: "41e68267-f142-468a-aec0-8782be18a799", nameKo: "서울 용산구", shortNameKo: "용산", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5313, lng: 126.9799 },
  { slug: "seoul-jongno", id: "2c640692-db01-4291-9415-673a65a8febc", nameKo: "서울 종로구", shortNameKo: "종로", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5949, lng: 126.9773 },
  { slug: "seoul-jung", id: "75757fe1-82cc-4f0d-9027-b164b5e1ec77", nameKo: "서울 중구", shortNameKo: "중구", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5601, lng: 126.9959 },
  { slug: "seoul-seongdong", id: "3dd43360-bd89-450f-9fd2-dc82600aa958", nameKo: "서울 성동구", shortNameKo: "성동", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.551, lng: 127.041 },
  { slug: "seoul-gwangjin", id: "8a17a73e-d308-4d11-a72b-505251afda30", nameKo: "서울 광진구", shortNameKo: "광진", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5467, lng: 127.0857 },
  { slug: "seoul-gangdong", id: "a95fff74-a840-47aa-a1f9-7256e3e5db6d", nameKo: "서울 강동구", shortNameKo: "강동", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5504, lng: 127.147 },
  { slug: "seoul-yeongdeungpo", id: "2f415c66-fb8c-4fd5-ae5e-27dff1ff1cba", nameKo: "서울 영등포구", shortNameKo: "영등포", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5223, lng: 126.9101 },
  { slug: "seoul-yangcheon", id: "2275bbd4-d53a-4c7f-ad41-cab8ab6ebba1", nameKo: "서울 양천구", shortNameKo: "양천", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5248, lng: 126.8555 },
  { slug: "seoul-gangseo", id: "31532075-5710-4354-9165-53d02fc7268d", nameKo: "서울 강서구", shortNameKo: "강서", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5613, lng: 126.8227 },
  { slug: "seoul-guro", id: "15540480-518c-42c2-a21e-73051fb4e7f0", nameKo: "서울 구로구", shortNameKo: "구로", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.4945, lng: 126.8565 },
  { slug: "seoul-geumcheon", id: "ca6fc251-6e94-4c0e-8d6f-76ae479ab20a", nameKo: "서울 금천구", shortNameKo: "금천", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.4606, lng: 126.9008 },
  { slug: "seoul-dongjak", id: "f543dc9c-f0b1-4bdc-ab56-92ef96b21769", nameKo: "서울 동작구", shortNameKo: "동작", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.4989, lng: 126.9518 },
  { slug: "seoul-gwanak", id: "29e29033-a44e-4817-8ad3-2fc4a1bc2fa4", nameKo: "서울 관악구", shortNameKo: "관악", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.4673, lng: 126.9454 },
  { slug: "seoul-seodaemun", id: "2733cfb2-ae5a-4944-9024-7809057b862b", nameKo: "서울 서대문구", shortNameKo: "서대문", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5778, lng: 126.9391 },
  { slug: "seoul-eunpyeong", id: "5237a1b8-c877-4c4c-9e86-2595a2f1a549", nameKo: "서울 은평구", shortNameKo: "은평", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.6192, lng: 126.927 },
  { slug: "seoul-seongbuk", id: "ce7c7a82-637c-4b62-ae7b-f61cc0dbc9e2", nameKo: "서울 성북구", shortNameKo: "성북", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.6057, lng: 127.0174 },
  { slug: "seoul-gangbuk", id: "979b2c1b-919f-480d-a9f2-090798842c4a", nameKo: "서울 강북구", shortNameKo: "강북", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.6434, lng: 127.0112 },
  { slug: "seoul-dobong", id: "47ba8bd1-df41-4aee-afe1-fbfa3a71e15e", nameKo: "서울 도봉구", shortNameKo: "도봉", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.6691, lng: 127.0324 },
  { slug: "seoul-nowon", id: "eab3cb5d-38dc-4357-b298-1d226ab2a36b", nameKo: "서울 노원구", shortNameKo: "노원", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.6524, lng: 127.075 },
  { slug: "seoul-jungnang", id: "5b3ab712-4995-422f-9b51-1dede2d94340", nameKo: "서울 중랑구", shortNameKo: "중랑", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5978, lng: 127.0929 },
  { slug: "seoul-dongdaemun", id: "176a6c97-90ff-4562-86e8-03cd0251e10e", nameKo: "서울 동대문구", shortNameKo: "동대문", level: "sigungu", macroRegion: "seoul", provinceCode: "11", lat: 37.5821, lng: 127.0549 },

  // === Gyeonggi & Incheon (21) ===
  { slug: "gg-bundang", id: "34ceabd7-566b-4845-98b6-f81a75fc72da", nameKo: "성남시 분당구", shortNameKo: "분당", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.3827, lng: 127.1189 },
  { slug: "gg-suwon", id: "2b5445fc-9964-4e35-b1fb-b89e53683dc6", nameKo: "수원시", shortNameKo: "수원", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.2636, lng: 127.0286 },
  { slug: "gg-yongin", id: "afa4f9eb-3d62-4752-9b2d-15ad7ceffa13", nameKo: "용인시", shortNameKo: "용인", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.2411, lng: 127.1776 },
  { slug: "gg-dongtan", id: "642ef2ae-773f-4672-aa57-0f7e2f694cda", nameKo: "화성시(동탄)", shortNameKo: "동탄", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.2006, lng: 127.0766 },
  { slug: "gg-pyeongtaek", id: "719468c2-bf01-4e5b-b5eb-7b9c644dc9b7", nameKo: "평택시", shortNameKo: "평택", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 36.9921, lng: 127.1129 },
  { slug: "gg-ilsan", id: "b3d041cd-0706-4ca6-ac73-4900ecf32d80", nameKo: "고양시(일산)", shortNameKo: "일산", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.6584, lng: 126.7747 },
  { slug: "gg-paju", id: "8f168563-84e0-4099-bf33-9f7b0a0effa8", nameKo: "파주시", shortNameKo: "파주", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.7599, lng: 126.78 },
  { slug: "gg-gimpo", id: "21d4ac12-9310-4053-81c6-a8da2cc81de0", nameKo: "김포시", shortNameKo: "김포", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.6152, lng: 126.7156 },
  { slug: "gg-bucheon", id: "6c52c2eb-639e-4d5a-bdfd-116f37aaf7c9", nameKo: "부천시", shortNameKo: "부천", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.5034, lng: 126.766 },
  { slug: "gg-gwangmyeong", id: "c7bf63cc-0b2d-4682-9b2b-e03b9ba048d7", nameKo: "광명시", shortNameKo: "광명", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.4786, lng: 126.8644 },
  { slug: "gg-anyang", id: "9b5a96de-72dc-48b7-973c-52fe26c27ecb", nameKo: "안양시 동안구", shortNameKo: "안양", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.3925, lng: 126.9511 },
  { slug: "gg-gunpo", id: "8129b4bb-40b3-4160-ad43-557c08335c8a", nameKo: "군포시", shortNameKo: "군포", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.3617, lng: 126.9352 },
  { slug: "gg-siheung", id: "7c0b5505-abb8-45e5-a2ba-7146e129ad8a", nameKo: "시흥시", shortNameKo: "시흥", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.38, lng: 126.803 },
  { slug: "gg-ansan", id: "c3b08fb2-e9c5-4902-bb2a-27740c309603", nameKo: "안산시", shortNameKo: "안산", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.3219, lng: 126.8309 },
  { slug: "gg-uijeongbu", id: "75e4b52d-0534-40f4-bb93-4cd00facaab5", nameKo: "의정부시", shortNameKo: "의정부", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.7381, lng: 127.0337 },
  { slug: "gg-namyangju", id: "4aac2250-f115-4697-b8ce-829eeac8f585", nameKo: "남양주시", shortNameKo: "남양주", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.636, lng: 127.2165 },
  { slug: "gg-guri", id: "a4e4f765-aa22-4285-a148-1f4dd3068574", nameKo: "구리시", shortNameKo: "구리", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.5943, lng: 127.1296 },
  { slug: "gg-hanam", id: "56f92bc8-2dd2-49cb-850d-2d91a0100dac", nameKo: "하남시", shortNameKo: "하남", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "31", lat: 37.5393, lng: 127.2148 },
  { slug: "incheon", id: "813d8868-0b73-4f1e-83d4-06f9c6f21d55", nameKo: "인천광역시", shortNameKo: "인천", level: "sido", macroRegion: "gyeonggi_incheon", provinceCode: "23", lat: 37.4563, lng: 126.7052 },
  { slug: "incheon-bupyeong", id: "e5c9dee9-fb3f-4fd2-8fd1-691910c8de33", nameKo: "인천 부평구", shortNameKo: "부평", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "23", lat: 37.5074, lng: 126.7218 },
  { slug: "incheon-songdo", id: "1bc13196-ff4f-428d-9dce-d8c34d7b4168", nameKo: "인천 연수구(송도)", shortNameKo: "송도", level: "sigungu", macroRegion: "gyeonggi_incheon", provinceCode: "23", lat: 37.3925, lng: 126.6498 },

  // === Gangwon (3) ===
  { slug: "chuncheon", id: "aa66a548-32e4-4735-9cb4-accc41f2ecea", nameKo: "춘천시", shortNameKo: "춘천", level: "sigungu", macroRegion: "gangwon", provinceCode: "32", lat: 37.8813, lng: 127.7298 },
  { slug: "wonju", id: "7c150d56-7479-4b9b-b228-8466d3622a7b", nameKo: "원주시", shortNameKo: "원주", level: "sigungu", macroRegion: "gangwon", provinceCode: "32", lat: 37.3422, lng: 127.9202 },
  { slug: "gangneung", id: "240781f4-ba41-46ba-88c5-b053bd3a0dc3", nameKo: "강릉시", shortNameKo: "강릉", level: "sigungu", macroRegion: "gangwon", provinceCode: "32", lat: 37.7519, lng: 128.8761 },

  // === Chungcheong (6) ===
  { slug: "cheonan", id: "7bd21478-88a7-4276-85a2-6606cf124d84", nameKo: "천안시", shortNameKo: "천안", level: "sigungu", macroRegion: "chungcheong", provinceCode: "34", lat: 36.8151, lng: 127.1139 },
  { slug: "asan", id: "b8c144ab-91b3-4ebd-b0fd-94e7cc57dd0e", nameKo: "아산시", shortNameKo: "아산", level: "sigungu", macroRegion: "chungcheong", provinceCode: "34", lat: 36.7898, lng: 127.0018 },
  { slug: "cheongju", id: "efc42098-44f5-4cbb-9f36-9de9630a05c0", nameKo: "청주시", shortNameKo: "청주", level: "sigungu", macroRegion: "chungcheong", provinceCode: "33", lat: 36.6424, lng: 127.489 },
  { slug: "sejong", id: "7177faad-83bb-4a4d-9314-a66dbcc2ccd2", nameKo: "세종특별자치시", shortNameKo: "세종", level: "sido", macroRegion: "chungcheong", provinceCode: "29", lat: 36.4801, lng: 127.289 },
  { slug: "daejeon", id: "bdb9edaa-46d8-4577-9343-13507f5206fd", nameKo: "대전광역시", shortNameKo: "대전", level: "sido", macroRegion: "chungcheong", provinceCode: "25", lat: 36.3504, lng: 127.3845 },
  { slug: "daejeon-dunsan", id: "2edf1850-e48d-4adb-8fc4-d3006e77125e", nameKo: "대전 서구(둔산)", shortNameKo: "둔산", level: "sigungu", macroRegion: "chungcheong", provinceCode: "25", lat: 36.3516, lng: 127.3788 },

  // === Yeongnam (12) ===
  { slug: "gumi", id: "5ae1d237-58f7-4654-9b01-26d0365203cf", nameKo: "구미시", shortNameKo: "구미", level: "sigungu", macroRegion: "yeongnam", provinceCode: "37", lat: 36.1195, lng: 128.3446 },
  { slug: "pohang", id: "44972680-30c1-4b92-9561-a584159d8a69", nameKo: "포항시", shortNameKo: "포항", level: "sigungu", macroRegion: "yeongnam", provinceCode: "37", lat: 36.019, lng: 129.3435 },
  { slug: "daegu", id: "e5209511-c45a-4d3e-93e6-f592e4c900e1", nameKo: "대구광역시", shortNameKo: "대구", level: "sido", macroRegion: "yeongnam", provinceCode: "22", lat: 35.8714, lng: 128.6014 },
  { slug: "daegu-suseong", id: "1d0f22dc-1dab-4efb-afc6-8fa465afc82e", nameKo: "대구 수성구", shortNameKo: "수성", level: "sigungu", macroRegion: "yeongnam", provinceCode: "22", lat: 35.8582, lng: 128.6306 },
  { slug: "ulsan", id: "7f5ff099-8212-4103-bd73-89108fd6cf6a", nameKo: "울산광역시", shortNameKo: "울산", level: "sido", macroRegion: "yeongnam", provinceCode: "26", lat: 35.5384, lng: 129.3114 },
  { slug: "yangsan", id: "f66221c5-4bb0-4f93-a6dd-b50335080e54", nameKo: "양산시", shortNameKo: "양산", level: "sigungu", macroRegion: "yeongnam", provinceCode: "38", lat: 35.335, lng: 129.0372 },
  { slug: "gimhae", id: "46b47f10-55dc-45e8-9bb0-fdf4091725d0", nameKo: "김해시", shortNameKo: "김해", level: "sigungu", macroRegion: "yeongnam", provinceCode: "38", lat: 35.2285, lng: 128.8894 },
  { slug: "changwon", id: "4457fb24-8f32-455c-993c-912a9df06ee6", nameKo: "창원시", shortNameKo: "창원", level: "sigungu", macroRegion: "yeongnam", provinceCode: "38", lat: 35.2279, lng: 128.6811 },
  { slug: "jinju", id: "748a00b7-cc50-4340-bfed-09c35a9e7770", nameKo: "진주시", shortNameKo: "진주", level: "sigungu", macroRegion: "yeongnam", provinceCode: "38", lat: 35.1802, lng: 128.1076 },
  { slug: "busan", id: "168563b7-d8a6-4eb8-940a-2784b655a9bf", nameKo: "부산광역시", shortNameKo: "부산", level: "sido", macroRegion: "yeongnam", provinceCode: "21", lat: 35.1796, lng: 129.0756 },
  { slug: "busan-seomyeon", id: "5dc0958a-d010-4325-a875-4a72502421c6", nameKo: "부산 부산진구(서면)", shortNameKo: "서면", level: "sigungu", macroRegion: "yeongnam", provinceCode: "21", lat: 35.1578, lng: 129.0596 },
  { slug: "busan-haeundae", id: "3d2b7da0-6a73-4350-8ec4-53a0d0acfdd0", nameKo: "부산 해운대구", shortNameKo: "해운대", level: "sigungu", macroRegion: "yeongnam", provinceCode: "21", lat: 35.1631, lng: 129.1636 },

  // === Honam (7) ===
  { slug: "iksan", id: "8806db42-0ee2-4cae-8a57-459b183901c8", nameKo: "익산시", shortNameKo: "익산", level: "sigungu", macroRegion: "honam", provinceCode: "35", lat: 35.9483, lng: 126.9576 },
  { slug: "jeonju", id: "78f8d3e2-1aca-4851-9a30-442a9a20c959", nameKo: "전주시", shortNameKo: "전주", level: "sigungu", macroRegion: "honam", provinceCode: "35", lat: 35.8242, lng: 127.148 },
  { slug: "gwangju", id: "e1585cbc-7858-4af6-8365-3d5a83e20580", nameKo: "광주광역시", shortNameKo: "광주", level: "sido", macroRegion: "honam", provinceCode: "24", lat: 35.1595, lng: 126.8526 },
  { slug: "gwangju-sangmu", id: "41057f9c-0a44-4dc7-92ea-c5258dd85a3e", nameKo: "광주 서구(상무)", shortNameKo: "상무", level: "sigungu", macroRegion: "honam", provinceCode: "24", lat: 35.152, lng: 126.8495 },
  { slug: "mokpo", id: "1b7a729b-1d81-4977-8d91-feba21681642", nameKo: "목포시", shortNameKo: "목포", level: "sigungu", macroRegion: "honam", provinceCode: "36", lat: 34.8118, lng: 126.3922 },
  { slug: "suncheon", id: "3389bed3-d515-4f38-bd2e-47df382610d0", nameKo: "순천시", shortNameKo: "순천", level: "sigungu", macroRegion: "honam", provinceCode: "36", lat: 34.9507, lng: 127.4872 },
  { slug: "yeosu", id: "acbe00cb-e58c-47f0-aac0-167aeade9ad5", nameKo: "여수시", shortNameKo: "여수", level: "sigungu", macroRegion: "honam", provinceCode: "36", lat: 34.7604, lng: 127.6622 },

  // === Jeju (1) ===
  { slug: "jeju", id: "9ad6a937-1cb7-4729-9928-f4fc240be536", nameKo: "제주특별자치도", shortNameKo: "제주", level: "sido", macroRegion: "jeju", provinceCode: "39", lat: 33.4996, lng: 126.5312 },
] as const;

export const KOREA_REGIONS: readonly KoreaRegionMeta[] = RAW_KOREA_REGIONS.map(
  (entry) => {
    const projected = projectNational(entry.lng, entry.lat);
    const normX = Number(
      Math.max(
        0,
        Math.min(100, (projected.x / NATIONAL_MAP_VIEWBOX.width) * 100),
      ).toFixed(1),
    );
    const normY = Number(
      Math.max(
        0,
        Math.min(100, (projected.y / NATIONAL_MAP_VIEWBOX.height) * 100),
      ).toFixed(1),
    );

    return {
      ...entry,
      macroRegionLabelKo: MACRO_REGION_LABELS[entry.macroRegion],
      x: normX,
      y: normY,
      isFeatured: FEATURED_SLUG_SET.has(entry.slug),
    };
  },
);

const REGION_BY_SLUG = new Map<string, KoreaRegionMeta>(
  KOREA_REGIONS.map((region) => [region.slug, region]),
);

const REGION_BY_ID = new Map<string, KoreaRegionMeta>(
  KOREA_REGIONS.map((region) => [region.id, region]),
);

const FEATURED_INDUSTRY_BY_KEY = new Map<string, FeaturedIndustryMeta>(
  FEATURED_INDUSTRIES.map((industry) => [industry.key, industry]),
);

export function getKoreaRegionBySlug(slug: string): KoreaRegionMeta | null {
  return REGION_BY_SLUG.get(slug.trim().toLowerCase()) ?? null;
}

export function getKoreaRegionById(id: string): KoreaRegionMeta | null {
  return REGION_BY_ID.get(id.trim()) ?? null;
}

export function getFeaturedIndustry(key: string): FeaturedIndustryMeta | null {
  return FEATURED_INDUSTRY_BY_KEY.get(key.trim()) ?? null;
}

/**
 * Resolves a live API region record onto our WGS84 coordinate map, falling back
 * gracefully if GenRank adds a new region slug in the future.
 */
export function resolveRegionMeta(raw: GenRankRegionRaw): KoreaRegionMeta {
  const known = getKoreaRegionBySlug(raw.slug) ?? getKoreaRegionById(raw.id);
  if (known) {
    return {
      ...known,
      id: raw.id || known.id,
    };
  }

  const macroRegion: KoreaMacroRegion = raw.slug.startsWith("seoul-")
    ? "seoul"
    : raw.slug.startsWith("gg-") || raw.slug.startsWith("incheon")
      ? "gyeonggi_incheon"
      : raw.slug.startsWith("busan") || raw.slug.startsWith("daegu")
        ? "yeongnam"
        : raw.slug.startsWith("gwangju")
          ? "honam"
          : raw.slug.startsWith("daejeon")
            ? "chungcheong"
            : "chungcheong";

  const fallbackLat = 36.35;
  const fallbackLng = 127.38;
  const projected = projectNational(fallbackLng, fallbackLat);

  return {
    slug: raw.slug,
    id: raw.id,
    nameKo: raw.name_ko,
    shortNameKo:
      raw.name_ko.replace(/(특별자치도|특별자치시|광역시|특별시|시|구)$/, "") ||
      raw.name_ko,
    level: raw.level === "sido" ? "sido" : "sigungu",
    macroRegion,
    macroRegionLabelKo: MACRO_REGION_LABELS[macroRegion],
    provinceCode: "25",
    lat: fallbackLat,
    lng: fallbackLng,
    x: Number(((projected.x / NATIONAL_MAP_VIEWBOX.width) * 100).toFixed(1)),
    y: Number(((projected.y / NATIONAL_MAP_VIEWBOX.height) * 100).toFixed(1)),
    isFeatured: false,
  };
}

/**
 * Selects up to `limit` representative regions for an industry, strictly intersecting
 * with the live published region slugs returned by `GET /regions?language=ko`.
 */
export function selectRepresentativeRegions(
  availableRegionSlugs: readonly string[],
  limit = 15,
): string[] {
  const cappedLimit = Math.max(1, Math.min(15, Math.trunc(limit)));
  const availableSet = new Set(availableRegionSlugs);
  const selected: string[] = [];

  for (const slug of FEATURED_OVERVIEW_REGION_SLUGS) {
    if (availableSet.has(slug)) {
      selected.push(slug);
      if (selected.length >= cappedLimit) {
        return selected;
      }
    }
  }

  for (const region of KOREA_REGIONS) {
    if (availableSet.has(region.slug) && !selected.includes(region.slug)) {
      selected.push(region.slug);
      if (selected.length >= cappedLimit) {
        return selected;
      }
    }
  }

  for (const slug of availableRegionSlugs) {
    if (!selected.includes(slug)) {
      selected.push(slug);
      if (selected.length >= cappedLimit) {
        return selected;
      }
    }
  }

  return selected;
}

# 공용 모듈(src/shared) 변경 기록

`src/shared`를 수정할 때마다 아래에 날짜·브랜치·변경 내용을 추가한다. (최신 항목이 위)

## 2026-11-12 · feature/roadmap
- 최초 생성
  - `diagnosis/`: 진단 정보 타입 `Diagnosis` (사업자 유형, 과세 유형, 업종, 폐업 예정일, 직원 고용 여부, 사업장 임차 여부)
  - `deadline/`: 날짜 유틸 `addDays`, `addMonths`, `endOfMonth`, `daysBetween` (YYYY-MM-DD 문자열, UTC 기준) + 테스트
  - `routes.ts`: 기능별 페이지 주소 `ROUTES` (home, roadmap, supportMatching, simulator, taxGuide, disposal)

# 공용 모듈(src/shared) 변경 기록

`src/shared`를 수정할 때마다 아래에 날짜·브랜치·변경 내용을 추가한다. (최신 항목이 위)

## 2026-11-12 · feature/roadmap — 마감일 규칙 타입
- `deadline/types.ts` 추가: `DeadlineRule` 타입 (계산 함수는 다음 단계에서 추가)
  - `base`: `'closureDate' | 'retireDate' | 'leaseEndDate'` (퇴직일은 폐업 예정일과 같다고 본다)
  - `kind`: `'offsetDays' | 'offsetMonths' | 'nextMonthDay' | 'nextYearMay'`
  - `value`: 숫자, 또는 진단 정보에서 읽는 값 `{ fromDiagnosis: 'leaseNoticeMonths', sign: -1 }`
  - `shift`: 휴일이면 `'forward'`(다음 영업일, 법정 신고 마감) / `'backward'`(직전 영업일, "○일 전까지" 할 일)
  - `recommended?`: true면 법정 기한이 아닌 권장 시점
- `deadline/index.ts`에서 위 타입들을 export

## 2026-11-12 · feature/roadmap — 공용 진단 데이터 타입과 저장소
- `diagnosis/types.ts`: `Diagnosis` 타입 재정의 (**기존 필드 변경 주의**)
  - 추가: `isLicensedIndustry`, `businessNumber?`, `leaseEndDate?`, `leaseNoticeMonths`(기본 2), `operatingYears`,
    `employeeCount`, `enrolledPrograms { yellowUmbrella, selfEmployedInsurance }`, `afterPlan`
  - 변경: `industry` string → `Industry` 유니온 (`restaurant | beauty | retail | online | other`),
    `taxType`에 `null`(모름) 허용
  - 삭제: `hasEmployees` → `employeeCount > 0`으로 판단
  - 유지: `businessType`, `closureDate`, `isLeased` (finance 모듈 `BusinessProfile`과 같은 이름·값)
  - 값은 영문 코드로 저장하고 한국어 문구는 `labels.ts`의 라벨 맵(`INDUSTRY_LABELS` 등)을 쓴다
- `diagnosis/industry.ts`: `inferLicensedIndustry(industry)` — 업종으로 허가·신고 업종 여부 기본값 계산
- `diagnosis/store.ts`: localStorage 저장소 (키 `closure-navigator:diagnosis:v1`)
  - `getDiagnosis`, `saveDiagnosis`, `updateDiagnosis`, `clearDiagnosis`, `subscribeDiagnosis`
  - 진단 정보는 이 함수들로만 읽고 쓴다 (나중에 서버 DB로 바꿀 때 이 파일만 교체)
- `diagnosis/useDiagnosis.ts`: React 훅 — 한 컴포넌트에서 수정하면 다른 컴포넌트·다른 탭에도 반영
- `diagnosis/mockDiagnosis.ts`: 예시 데이터 `mockDiagnosis`, `createMockDiagnosis(기준일)`
- `deadline/date.ts`: `todayString()` 추가 — 기기 시간대 기준 오늘 날짜(YYYY-MM-DD)

## 2026-11-12 · feature/roadmap — 최초 생성
- 최초 생성
  - `diagnosis/`: 진단 정보 타입 `Diagnosis` (사업자 유형, 과세 유형, 업종, 폐업 예정일, 직원 고용 여부, 사업장 임차 여부)
  - `deadline/`: 날짜 유틸 `addDays`, `addMonths`, `endOfMonth`, `daysBetween` (YYYY-MM-DD 문자열, UTC 기준) + 테스트
  - `routes.ts`: 기능별 페이지 주소 `ROUTES` (home, roadmap, supportMatching, simulator, taxGuide, disposal)

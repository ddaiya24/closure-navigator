# 폐업 로드맵

진단 정보를 바탕으로 폐업 절차를 9단계 항목으로 보여 주고, 항목마다 마감일을 계산한다.

- `data/` — 단계(`stages.ts`)와 항목(`items.ts`) 데이터
- `logic/` — 진단 기반 필터링(`buildRoadmap`) 등 순수 함수
- `components/`, `RoadmapPage.tsx` — 화면

마감일 계산과 공휴일은 공용 모듈 `src/shared/deadline`을 쓴다.

## 공휴일 데이터 갱신 (한국천문연구원 특일 정보 API)

이 프로젝트는 서버가 없어서 화면에서 API를 직접 부르면 인증키가 노출된다.
그래서 공휴일을 미리 받아 `src/shared/deadline/holidays.json`에 저장해 두고 그 파일을 쓴다.

### 1. 인증키 준비 (처음 한 번)

1. [공공데이터포털](https://www.data.go.kr)에서 **한국천문연구원_특일 정보**를 활용 신청한다.
2. `.env.example`을 `.env.local`로 복사하고 `HOLIDAY_API_KEY`에 인증키를 넣는다.
   Encoding 키와 Decoding 키 어느 쪽이든 된다.

```sh
cp .env.example .env.local
```

`.env.local`은 `.gitignore`에 들어 있어서 커밋되지 않는다. 인증키는 절대 커밋하지 않는다.

### 2. 실행

```sh
node scripts/fetch-holidays.mjs            # 올해와 내년
node scripts/fetch-holidays.mjs 2027 2028  # 연도 지정
```

- 지정한 연도의 1~12월 공휴일을 받아 `holidays.json`에 `'YYYY-MM-DD'` 배열로 저장한다.
- 받지 않은 연도의 기존 데이터는 그대로 남는다.
- 실행 후 `npm test`로 확인하고 `holidays.json`을 커밋한다.

`package.json`은 팀원 브랜치와 똑같이 유지해야 해서 npm 스크립트로 등록하지 않았다.

### 데이터를 고르는 규칙

- `holidays.json`에 있는 연도는 그 데이터만 쓴다.
- 파일이 비어 있거나 없는 연도는 `holidays.ts`의 기본 목록(2026~2027년, API 데이터와 맞춰 둔 값)을 쓴다.
- 노동절(5월 1일, 옛 근로자의 날)이 빠진 연도는 세금 신고 기한 계산을 위해 채워 넣는다. (2026년부터는 API에 들어 있다)
- 키가 없어도 앱과 테스트는 기본 목록으로 정상 동작한다.

공휴일은 해마다 바뀐다(대체공휴일, 선거일, 임시공휴일). 매년 말에 다음 해 데이터를 받아 갱신한다.

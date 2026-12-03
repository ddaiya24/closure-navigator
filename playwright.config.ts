import { defineConfig } from '@playwright/test'

/**
 * 브라우저 테스트 (Playwright) — 메인 앱 기준.
 * 실행: PLAYWRIGHT_CHANNEL=chrome npm run test:browser   (PC에 설치된 크롬 사용, 브라우저 별도 다운로드 없음)
 *
 * - 테스트 전에 프로덕션 빌드를 만들고 3200번 포트로 켠다 (개발 서버 3000번과 겹치지 않게)
 * - 캘린더·커뮤니티 테스트는 2026-11-25 calendar/·community/ 단독 앱에서 옮겨 왔다.
 *   캘린더는 원래 설정대로 시간대를 America/Los_Angeles로 둔다 (한국 시간 기준 D-day 계산을 확인하는 테스트)
 * - 테스트 서버는 DATABASE_URL을 비워 커뮤니티를 로컬 체험 모드로 켠다 (2026-12-03).
 *   .env.local에 DB 주소가 있어도 테스트가 실제 Neon DB에 글을 쓰지 않게 하기 위해서다
 */
const PORT = 3200

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: 'calendar', testDir: './e2e/calendar', use: { timezoneId: 'America/Los_Angeles' } },
    { name: 'community', testDir: './e2e/community' },
  ],
  webServer: {
    command: `npm run build && npm run start -- -H 127.0.0.1 -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/calendar`,
    reuseExistingServer: false,
    env: { DATABASE_URL: '' },
    timeout: 240_000,
  },
})

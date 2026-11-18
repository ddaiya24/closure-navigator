import { defineConfig } from 'vitest/config'

// 테스트는 순수 함수만 다루므로 브라우저 없이 Node 환경에서 실행한다
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})

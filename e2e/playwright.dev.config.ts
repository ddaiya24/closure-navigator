import { defineConfig } from '@playwright/test'
import productionConfig from '../playwright.config'

const port = 3201

export default defineConfig({
  ...productionConfig,
  testDir: '.',
  outputDir: '../test-results',
  projects: productionConfig.projects?.map(project => ({
    ...project,
    testDir: project.name === 'calendar' ? './calendar' : './community',
  })),
  use: { ...productionConfig.use, baseURL: `http://127.0.0.1:${port}` },
  grepInvert: /without exposing the test screen on production|guests can browse the example/,
  webServer: {
    command: `npm run dev -- -H 127.0.0.1 -p ${port}`,
    url: `http://127.0.0.1:${port}/calendar`,
    reuseExistingServer: false,
    cwd: '..',
    env: { DATABASE_URL: '' },
    timeout: 240_000,
  },
})

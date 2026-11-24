import { defineConfig } from '@playwright/test'
const team=process.env.CALENDAR_TEAM_VALIDATION==='1'
const port=team?3201:3200
export default defineConfig({
  testDir:'./browser-tests-next',
  use:{baseURL:`http://127.0.0.1:${port}`,channel:process.env.PLAYWRIGHT_CHANNEL||undefined,timezoneId:'America/Los_Angeles'},
  webServer:{
    command:`npm run start -- -H 127.0.0.1 -p ${port}`,
    cwd:team?(process.env.CALENDAR_TEAM_ROOT||'/Users/heesunyoum/Documents/GitHub/closure-calendar-team-validation'):'.',
    url:`http://127.0.0.1:${port}/calendar`,reuseExistingServer:false,
  },
})

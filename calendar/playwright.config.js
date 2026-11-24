import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './browser-tests',
  use: { channel: process.env.PLAYWRIGHT_CHANNEL || undefined, baseURL:'http://127.0.0.1:3100', timezoneId:'America/Los_Angeles' },
  webServer: { command:'node server.js', url:'http://127.0.0.1:3100', env:{PORT:'3100'}, reuseExistingServer:false },
});

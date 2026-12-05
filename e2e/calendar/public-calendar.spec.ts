import { expect, test } from '@playwright/test'

test('the regular calendar opens without exposing the test screen on production', async ({ page, request }) => {
  await page.goto('/calendar')
  await expect(page.getByRole('heading', { name: '일정 캘린더' })).toBeVisible()

  expect((await request.get('/calendar/integration-test')).status()).toBe(404)
})

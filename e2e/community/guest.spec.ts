import { expect, test } from '@playwright/test'

test('guests can browse the example but must sign in to write', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '가상 사례 불러오기' }).click()
  await page.waitForURL('**/dashboard')
  await page.goto('/community')
  await expect(page.getByText('이 브라우저에 저장된 예시 게시글을 볼 수 있어요.')).toBeVisible()
  await expect(page.getByRole('link', { name: '로그인하고 글쓰기' })).toHaveAttribute('href', '/login')
  await expect(page.getByLabel('체험 상태')).toHaveCount(0)
  const example = page.getByRole('link').filter({ hasText: '카페 정리합니다' })
  await expect(example).toBeVisible()
  await example.click()
  await expect(page.getByRole('heading', { name: /카페 정리합니다/ })).toBeVisible()
  await expect(page.getByRole('button', { name: '댓글 등록' })).toBeDisabled()

  await page.goto('/community/new')
  await expect(page.getByRole('button', { name: '등록', exact: true })).toBeDisabled()
})

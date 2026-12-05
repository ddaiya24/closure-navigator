import { beforeEach, expect, it, vi } from 'vitest'
import { POST as createPost } from '@/app/api/community/posts/route'
import { POST as createComment } from '@/app/api/community/posts/[id]/comments/route'
import { GET as getCommunitySession } from '@/app/api/community/session/route'
import { getSessionUser } from '@/lib/auth/server/session'
import { requireUser } from '../server/apiHandler'

vi.mock('server-only', () => ({}))
vi.mock('@/lib/auth/server/session', () => ({ getSessionUser: vi.fn() }))
vi.mock('@/lib/shared/db/client', () => ({ isDbConfigured: () => true }))
vi.mock('../server/repository', () => ({
  createPost: vi.fn(),
  listPosts: vi.fn(),
  createComment: vi.fn(),
  listComments: vi.fn(),
  PostRateLimitError: class extends Error {},
}))

beforeEach(() => {
  vi.mocked(getSessionUser).mockResolvedValue(null)
})

it('keeps community browsing available without a session and rejects anonymous writes', async () => {
  const session = await getCommunitySession()
  await expect(session.json()).resolves.toEqual({ mode: 'db', user: null, account: false })

  const request = new Request('http://localhost/api/community/posts', {
    method: 'POST',
    headers: { 'x-demo-user': 'demo-a' },
  })
  const context = { params: Promise.resolve({ id: 'post-id' }) }
  expect((await createPost(request)).status).toBe(401)
  expect((await createComment(request, context)).status).toBe(401)
})

it('uses the logged-in account as the writer', async () => {
  vi.mocked(getSessionUser).mockResolvedValue({ id: 'account-id', loginId: 'owner' })
  await expect(requireUser()).resolves.toEqual({ id: 'account-id', name: 'owner' })
})

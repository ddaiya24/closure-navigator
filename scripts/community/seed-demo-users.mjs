// 커뮤니티 초기 데이터: 체험 사용자 A·B를 users 테이블에 만든다 (2026-12-03).
//
// 실행 (프로젝트 폴더에서, .env.local에 DATABASE_URL이 있어야 한다):
//   node --env-file=.env.local scripts/community/seed-demo-users.mjs
//
// - 같은 닉네임의 사용자가 이미 있으면 다시 만들지 않는다 (몇 번 실행해도 결과가 같다)
// - id·닉네임은 src/lib/community/demoUsers.ts와 같다 — 바꾸면 함께 바꾼다
// - 실행하지 않아도 앱은 동작한다: 서버가 체험 사용자의 첫 요청 때 같은 방법으로 만든다

import { neon } from '@neondatabase/serverless'

const DEMO_USERS = [
  { id: 'de000000-0000-4000-8000-00000000000a', nickname: '체험 사용자 A' },
  { id: 'de000000-0000-4000-8000-00000000000b', nickname: '체험 사용자 B' },
]

const url = process.env.DATABASE_URL?.trim()
if (!url) {
  console.error('DATABASE_URL이 없습니다. .env.local에 넣은 뒤 다음처럼 실행해 주세요:')
  console.error('  node --env-file=.env.local scripts/community/seed-demo-users.mjs')
  process.exit(1)
}

const sql = neon(url)

for (const user of DEMO_USERS) {
  const created = await sql.query(
    `insert into users (id, nickname)
     select $1::uuid, $2
     where not exists (select 1 from users where nickname = $2)
     on conflict (id) do nothing
     returning id`,
    [user.id, user.nickname],
  )
  const [row] = await sql.query('select id from users where nickname = $1 order by created_at, id limit 1', [user.nickname])
  console.log(`${user.nickname}: ${created.length ? '새로 만듦' : '이미 있음'} (id ${row?.id ?? '없음'})`)
}

// 발표용 가상 사례(볕들카페) 커뮤니티 글·댓글을 Neon DB에 넣는다 (2026-12-03).
//
// 실행 (프로젝트 폴더에서, .env.local에 DATABASE_URL이 있어야 한다):
//   node --env-file=.env.local scripts/community/seed-demo-posts.mjs
//
// - 글·댓글 내용은 src/lib/shared/demo/communityPosts.json (화면 로컬 모드와 같은 파일)
// - 닉네임이 같은 사용자가 있으면 그 사용자를 쓰고, 없으면 만든다
// - 같은 작성자·같은 제목의 글(삭제 안 된 것)이 이미 있으면 건너뛴다 → 여러 번 실행해도 중복되지 않는다
// - 지우려면: node --env-file=.env.local scripts/community/seed-demo-posts.mjs --remove
//   (이 파일의 글만 소프트 삭제한다. 다른 글·사용자는 건드리지 않는다)

import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

const url = process.env.DATABASE_URL?.trim()
if (!url) {
  console.error('DATABASE_URL이 없습니다. .env.local에 넣은 뒤 다음처럼 실행해 주세요:')
  console.error('  node --env-file=.env.local scripts/community/seed-demo-posts.mjs')
  process.exit(1)
}

const data = JSON.parse(readFileSync(new URL('../../src/lib/shared/demo/communityPosts.json', import.meta.url), 'utf8'))
const sql = neon(url)
const remove = process.argv.includes('--remove')

async function userId(nickname) {
  const find = () => sql.query('select id from users where nickname = $1 order by created_at, id limit 1', [nickname])
  let [row] = await find()
  if (!row) {
    if (remove) return null
    ;[row] = await sql.query('insert into users (nickname) values ($1) returning id', [nickname])
  }
  return row.id
}

const ids = new Map()
for (const user of data.users) ids.set(user.key, await userId(user.nickname))

let created = 0
let skipped = 0
for (const post of data.posts) {
  const authorId = ids.get(post.author)
  if (!authorId) continue
  const [existing] = await sql.query('select id from posts where author_id = $1 and title = $2 and deleted_at is null limit 1', [authorId, post.title])
  if (remove) {
    if (existing) {
      await sql.query('update posts set deleted_at = now() where id = $1', [existing.id])
      created++
    }
    continue
  }
  if (existing) {
    skipped++
    continue
  }
  const [row] = await sql.query(
    `insert into posts (author_id, category, title, body, trade_status, source, created_at, updated_at)
     values ($1, $2, $3, $4, $5, 'manual', $6::timestamptz, $6::timestamptz) returning id`,
    [authorId, post.category, post.title, post.body, post.tradeStatus, post.createdAt],
  )
  for (const comment of post.comments) {
    await sql.query(
      'insert into comments (post_id, author_id, body, created_at, updated_at) values ($1, $2, $3, $4::timestamptz, $4::timestamptz)',
      [row.id, ids.get(comment.author), comment.body, comment.createdAt],
    )
  }
  created++
}

console.log(remove ? `가상 사례 글 ${created}개를 삭제했습니다.` : `가상 사례 글 ${created}개를 넣었습니다. 이미 있어 건너뛴 글 ${skipped}개.`)

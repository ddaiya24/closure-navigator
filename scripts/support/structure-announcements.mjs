#!/usr/bin/env node
/**
 * 기업마당 공고문 → SupportProgram 구조화 (Claude Messages API, 내 컴퓨터에서 필요할 때만 실행).
 *
 * 비용이 들고 AI가 뽑은 조건은 사람이 검토해야 하므로 화면에서 자동으로 돌리지 않는다.
 * 결과: src/lib/support/data/announcements.structured.json (origin 'ai-structured', needsReview true)
 *
 * 실행 (저장소 루트에서):
 *   node scripts/support/structure-announcements.mjs --dry-run          # Claude를 부르지 않고 보낼 요청만 확인
 *   node scripts/support/structure-announcements.mjs                    # 아직 안 한 공고 3개만 (기본)
 *   node scripts/support/structure-announcements.mjs --limit 10
 *   node scripts/support/structure-announcements.mjs --all              # 아직 안 한 공고 전부
 *   node scripts/support/structure-announcements.mjs --input 파일.json  # 기업마당 대신 공고 목록 파일(Announcement[])로
 *
 * 필요한 값 (.env.local): ANTHROPIC_API_KEY, ANTHROPIC_MODEL(없으면 claude-opus-5-5), BIZINFO_API_KEY(--input이 없을 때)
 *
 * Claude API 요청 형식 (Claude API 참고 자료 2026-11-03 기준):
 * - POST https://api.anthropic.com/v1/messages, 헤더 x-api-key / anthropic-version: 2026-10-21
 * - 도구 사용 + strict: true로 JSON 스키마를 강제한다. Claude Opus 5.5 등은 tool_choice로 특정 도구를 강제하면 400이라
 *   tool_choice: auto + 지시문으로 도구를 쓰게 하고, 도구 호출이 없으면 한 번 다시 요청한다
 * - 안전 분류기가 거절하면(stop_reason: refusal) 서버 측 대체 모델(fallbacks: 'default')로 다시 시도하게 한다
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// 이 스크립트는 src의 TypeScript 파일을 Node로 바로 불러온다 (타입 표기만 지우고 실행).
// package.json에 "type"이 없어서 나오는 'ES 모듈로 다시 해석' 경고만 숨긴다 (package.json은 팀 공용이라 고치지 않음).
process.removeAllListeners('warning')
process.on('warning', (w) => {
  if (w.code !== 'MODULE_TYPELESS_PACKAGE_JSON') console.warn(`${w.name}: ${w.message}`)
})

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const ENV_FILE = resolve(ROOT, '.env.local')
const OUTPUT = resolve(ROOT, 'src/lib/support/data/announcements.structured.json')

const { ALLOWED_FIELDS } = await import(resolve(ROOT, 'src/lib/support/data/types.ts'))
const { STAGES } = await import(resolve(ROOT, 'src/lib/roadmap/data/stages.ts'))
const { fetchAnnouncements, openAnnouncements } = await import(resolve(ROOT, 'src/lib/support/logic/announcements.ts'))
const {
  STRUCTURE_SYSTEM_PROMPT,
  STRUCTURE_TOOL_NAME,
  announcementPrompt,
  announcementSourceText,
  buildStructureTool,
  validateStructuredOutput,
} = await import(resolve(ROOT, 'src/lib/support/logic/aiStructure.ts'))

const API_URL = 'https://api.anthropic.com/v1/messages'
const API_VERSION = '2026-10-21'
const DEFAULT_MODEL = 'claude-opus-5-5'
/** 서버 측 대체 모델(fallbacks: 'default')을 받는 모델 */
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-fable-5-2', 'claude-fable-5-1', 'claude-sonnet-5-5'])
const FALLBACK_BETA = 'server-side-fallback-2026-07-01'
const DEFAULT_LIMIT = 3
const MAX_RETRIES = 2

/* ───────── 설정 ───────── */

function parseArgs(argv) {
  const args = { limit: DEFAULT_LIMIT, dryRun: false, input: null }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--all') args.limit = Infinity
    else if (a === '--dry-run') args.dryRun = true
    else if (a === '--limit') args.limit = Number(argv[++i])
    else if (a === '--input') args.input = argv[++i]
    else throw new Error(`알 수 없는 옵션: ${a}`)
  }
  if (!(args.limit > 0)) throw new Error('--limit은 1 이상의 숫자로 주세요.')
  return args
}

function loadEnv() {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
  return {
    apiKey: process.env.ANTHROPIC_API_KEY?.trim() || null,
    model: process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL,
    bizinfoKey: process.env.BIZINFO_API_KEY?.trim() || null,
  }
}

/** 기기 시간대 기준 오늘 (YYYY-MM-DD) */
function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function readOutput() {
  if (!existsSync(OUTPUT)) return { version: 1, items: [] }
  const data = JSON.parse(readFileSync(OUTPUT, 'utf8'))
  if (data?.version !== 1 || !Array.isArray(data.items)) throw new Error(`${OUTPUT} 형식이 올바르지 않습니다.`)
  return data
}

function writeOutput(data) {
  writeFileSync(OUTPUT, `${JSON.stringify(data, null, 2)}\n`)
}

/* ───────── 공고 가져오기 ───────── */

async function loadAnnouncements(args, env) {
  if (args.input) {
    const items = JSON.parse(readFileSync(resolve(process.cwd(), args.input), 'utf8'))
    if (!Array.isArray(items)) throw new Error('--input 파일은 공고(Announcement) 배열이어야 합니다.')
    return items
  }
  const result = await fetchAnnouncements(env.bizinfoKey ?? undefined, (url) => fetch(url))
  if (!result.ok) {
    const hint = result.reason === 'missing-key' ? ' (.env.local에 BIZINFO_API_KEY를 넣거나 --input으로 공고 파일을 주세요)' : ''
    throw new Error(`기업마당 공고를 가져오지 못했습니다: ${result.reason}${hint}`)
  }
  return openAnnouncements(result.items, today())
}

/* ───────── Claude 호출 ───────── */

function buildRequest(env, announcement, tool, extraMessages = []) {
  const body = {
    model: env.model,
    max_tokens: 16000,
    // 지시문·도구는 매번 같으므로 캐시해 공고마다 다시 비용을 내지 않게 한다
    cache_control: { type: 'ephemeral' },
    system: STRUCTURE_SYSTEM_PROMPT,
    tools: [tool],
    tool_choice: { type: 'auto' },
    output_config: { effort: 'medium' },
    messages: [{ role: 'user', content: announcementPrompt(announcement) }, ...extraMessages],
  }
  const headers = {
    'content-type': 'application/json',
    'x-api-key': env.apiKey ?? '(dry-run)',
    'anthropic-version': API_VERSION,
  }
  if (FALLBACK_MODELS.has(env.model)) {
    body.fallbacks = 'default'
    headers['anthropic-beta'] = FALLBACK_BETA
  }
  return { headers, body }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 429·5xx·네트워크 오류는 잠시 뒤 다시 시도, 그 밖의 오류(400 등)는 바로 실패 */
async function postMessages({ headers, body }) {
  for (let attempt = 0; ; attempt++) {
    let res
    try {
      res = await fetch(API_URL, { method: 'POST', headers, body: JSON.stringify(body) })
    } catch (error) {
      if (attempt < MAX_RETRIES) {
        await sleep(2000 * (attempt + 1))
        continue
      }
      throw new Error(`네트워크 오류: ${error.message}`)
    }
    if (res.ok) return res.json()
    const text = await res.text()
    const retryable = res.status === 429 || res.status >= 500
    if (retryable && attempt < MAX_RETRIES) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 3000 * (attempt + 1)
      await sleep(wait)
      continue
    }
    throw new Error(`Claude API 오류 ${res.status}: ${text.slice(0, 500)}`)
  }
}

/** 공고 하나 구조화: 도구 입력을 돌려준다 (없으면 이유와 함께 null) */
async function structureOne(env, announcement, tool) {
  let request = buildRequest(env, announcement, tool)
  let response = await postMessages(request)
  const usage = [response.usage]

  const findTool = (r) => r.content?.find((b) => b.type === 'tool_use' && b.name === STRUCTURE_TOOL_NAME)
  if (response.stop_reason === 'refusal') return { input: null, reason: `거절됨 (${response.stop_details?.category ?? '분류 없음'})`, usage }
  if (response.stop_reason === 'max_tokens') return { input: null, reason: '출력이 max_tokens에서 잘림', usage }

  // tool_choice: auto라 도구를 안 쓸 수 있다 → 한 번만 다시 요청
  if (!findTool(response)) {
    request = buildRequest(env, announcement, tool, [
      { role: 'assistant', content: response.content },
      { role: 'user', content: `${STRUCTURE_TOOL_NAME} 도구로 결과를 기록해 줘. 공고문에 없는 값은 null 또는 빈 배열로 둬.` },
    ])
    response = await postMessages(request)
    usage.push(response.usage)
    if (response.stop_reason === 'refusal') return { input: null, reason: '거절됨', usage }
  }
  const block = findTool(response)
  return block ? { input: block.input, model: response.model, usage } : { input: null, reason: '도구 호출 없음', usage }
}

/* ───────── 출력 ───────── */

function won(n) {
  return n === null || n === undefined ? '-' : `${n.toLocaleString('ko-KR')}원`
}

function printSideBySide(announcement, result) {
  const line = '─'.repeat(72)
  console.log(`\n${line}\n▶ ${announcement.title} (${announcement.id})\n${line}`)
  console.log('【원문】')
  console.log(announcementSourceText(announcement))
  console.log('\n【구조화 결과】')
  if (!result.program) {
    console.log('  (버림)')
  } else {
    const p = result.program
    console.log(`  이름: ${p.name} / 기관: ${p.provider} / 분류: ${p.category} / 로드맵 단계: ${p.timing.stageId}`)
    console.log(`  지원: ${p.benefit.summary}`)
    console.log(`  최대 금액: ${won(p.benefit.maxAmount)}${result.evidence.maxAmount ? `  ← "${result.evidence.maxAmount}"` : ''}`)
    console.log(`  평당 금액: ${won(p.benefit.perPyeong)}${result.evidence.perPyeong ? `  ← "${result.evidence.perPyeong}"` : ''}`)
    console.log('  조건(rules):')
    for (const r of p.rules) console.log(`    - ${r.label} [${r.field} ${r.op} ${JSON.stringify(r.value)}]  ← "${result.evidence.rules[r.id]}"`)
    if (p.rules.length === 0) console.log('    (없음)')
    console.log('  직접 확인할 조건(unmappedConditions):')
    for (const u of result.evidence.unmappedConditions) console.log(`    - ${u.text}  ← "${u.evidence}"`)
    if (p.unmappedConditions.length === 0) console.log('    (없음)')
    console.log(`  신청처: ${p.apply.where} / 순서 ${p.apply.steps.length}개 / 서류 ${p.apply.documents.length}개`)
    console.log(`  접수: ${p.recruitPeriod ? `${p.recruitPeriod.start} ~ ${p.recruitPeriod.end}` : p.recruitNote}`)
  }
  if (result.dropped.length > 0) {
    console.log('  ⚠ 검증에서 버린 항목:')
    for (const d of result.dropped) console.log(`    - ${d}`)
  }
}

/* ───────── 실행 ───────── */

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const env = loadEnv()
  if (!args.dryRun && !env.apiKey) {
    throw new Error('.env.local에 ANTHROPIC_API_KEY가 없습니다. (요청만 확인하려면 --dry-run)')
  }

  const output = readOutput()
  const done = new Set(output.items.map((x) => x.announcementId))
  const all = await loadAnnouncements(args, env)
  const todo = all.filter((a) => !done.has(a.id)).slice(0, args.limit)
  console.log(`공고 ${all.length}개 중 이미 구조화 ${all.length - all.filter((a) => !done.has(a.id)).length}개, 이번에 처리 ${todo.length}개 (모델: ${env.model})`)

  const tool = buildStructureTool(ALLOWED_FIELDS, STAGES.map((s) => s.id))
  const ctx = { allowedFields: ALLOWED_FIELDS, stageIds: STAGES.map((s) => s.id), today: today() }

  if (args.dryRun) {
    for (const a of todo) {
      console.log(`\n▶ ${a.title} (${a.id})`)
      console.log(announcementSourceText(a))
    }
    if (todo[0]) {
      const { headers, body } = buildRequest(env, todo[0], tool)
      console.log('\n【첫 공고의 요청 (키는 표시하지 않음)】')
      console.log(JSON.stringify({ url: API_URL, headers: { ...headers, 'x-api-key': '***' }, body }, null, 2))
    }
    console.log('\n--dry-run: Claude를 호출하지 않았고 파일도 바꾸지 않았습니다.')
    return
  }

  let saved = 0
  const totalUsage = { input_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 0 }
  for (const a of todo) {
    let result
    try {
      const response = await structureOne(env, a, tool)
      for (const u of response.usage) for (const k of Object.keys(totalUsage)) totalUsage[k] += u?.[k] ?? 0
      result = response.input
        ? validateStructuredOutput(response.input, a, ctx)
        : { program: null, evidence: null, dropped: [`[공고 전체] ${response.reason}`] }
      if (result.program) {
        // 하나씩 바로 저장한다 (중간에 멈춰도 앞의 결과가 남게)
        output.items.push({
          announcementId: a.id,
          structuredAt: ctx.today,
          model: response.model ?? env.model,
          program: result.program,
          evidence: result.evidence,
          dropped: result.dropped,
        })
        writeOutput(output)
        saved++
      }
    } catch (error) {
      result = { program: null, evidence: null, dropped: [`[공고 전체] ${error.message}`] }
    }
    printSideBySide(a, result)
  }
  console.log(`\n저장 ${saved}개 / 처리 ${todo.length}개 → ${OUTPUT}`)
  // 캐시를 켜 두면 입력은 세 가지로 나뉜다: 캐시 안 된 입력 / 캐시 쓰기(처음, 약 1.25배) / 캐시 읽기(약 0.1배)
  console.log(
    `토큰: 입력 ${totalUsage.input_tokens} + 캐시 쓰기 ${totalUsage.cache_creation_input_tokens} + 캐시 읽기 ${totalUsage.cache_read_input_tokens}, 출력 ${totalUsage.output_tokens}`,
  )
}

main().catch((error) => {
  console.error(`실패: ${error.message}`)
  process.exitCode = 1
})

#!/usr/bin/env node
/**
 * 한국천문연구원 특일 정보 API(공공데이터포털 getRestDeInfo)로 공휴일을 받아
 * src/lib/shared/deadline/holidays.json에 'YYYY-MM-DD' 배열로 저장한다.
 *
 * 사용법: node scripts/fetch-holidays.mjs [연도...]
 *   - 연도를 주지 않으면 올해와 내년을 받는다.
 *   - 인증키는 .env.local의 HOLIDAY_API_KEY에서 읽는다 (.env.example 참고).
 *   - 받지 않은 연도의 기존 데이터는 그대로 남긴다.
 *
 * 화면(브라우저)에서 API를 직접 부르면 인증키가 노출되므로, 이렇게 미리 받아 저장한다.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ENV_FILE = resolve(ROOT, '.env.local')
const OUTPUT = resolve(ROOT, 'src/lib/shared/deadline/holidays.json')
const ENDPOINT = 'https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo'

/** .env.local → 환경변수 → 없으면 null */
export function readApiKey() {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
  const key = process.env.HOLIDAY_API_KEY?.trim()
  return key ? key : null
}

/**
 * 공공데이터포털은 Encoding 키(이미 % 인코딩됨)와 Decoding 키를 함께 준다.
 * 어느 쪽을 넣어도 동작하도록, 이미 인코딩된 키는 그대로 쓴다.
 */
export function encodeServiceKey(key) {
  return key.includes('%') ? key : encodeURIComponent(key)
}

/**
 * API 응답(JSON)에서 공휴일 날짜를 꺼낸다.
 * - 공휴일이 없으면 items가 빈 문자열('')로 온다.
 * - 한 건이면 item이 배열이 아니라 객체로 온다.
 */
export function parseHolidays(json) {
  const header = json?.response?.header
  if (header?.resultCode !== '00') {
    throw new Error(`API 오류: ${header?.resultCode ?? '알 수 없음'} ${header?.resultMsg ?? ''}`.trim())
  }
  const item = json.response.body?.items?.item
  const list = item === undefined ? [] : Array.isArray(item) ? item : [item]
  return list
    .filter((entry) => entry.isHoliday === 'Y')
    .map((entry) => {
      const s = String(entry.locdate)
      return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
    })
}

async function fetchMonth(serviceKey, year, month) {
  const params = `solYear=${year}&solMonth=${String(month).padStart(2, '0')}&numOfRows=50&_type=json`
  const response = await fetch(`${ENDPOINT}?serviceKey=${serviceKey}&${params}`)
  const text = await response.text()
  if (!response.ok) throw new Error(`HTTP ${response.status} (${year}년 ${month}월)`)
  // 인증 오류 등은 _type=json을 줘도 XML로 오는 경우가 있다
  if (!text.trimStart().startsWith('{')) {
    const reason = /<returnAuthMsg>([^<]+)/.exec(text)?.[1] ?? /<resultMsg>([^<]+)/.exec(text)?.[1] ?? text.slice(0, 120)
    throw new Error(`API가 JSON이 아닌 응답을 보냈습니다 (${year}년 ${month}월): ${reason}`)
  }
  return parseHolidays(JSON.parse(text))
}

function readExisting() {
  if (!existsSync(OUTPUT)) return []
  try {
    const data = JSON.parse(readFileSync(OUTPUT, 'utf8'))
    return Array.isArray(data) ? data.filter((d) => typeof d === 'string') : []
  } catch {
    return []
  }
}

async function main() {
  const key = readApiKey()
  if (!key) {
    console.error('HOLIDAY_API_KEY가 없습니다. .env.example을 .env.local로 복사하고 인증키를 넣어 주세요.')
    process.exit(1)
  }

  const thisYear = new Date().getFullYear()
  const years = process.argv.slice(2).map(Number)
  const targetYears = years.length > 0 ? years : [thisYear, thisYear + 1]
  if (targetYears.some((y) => !Number.isInteger(y) || y < 2000 || y > 2100)) {
    console.error(`연도가 올바르지 않습니다: ${process.argv.slice(2).join(' ')}`)
    process.exit(1)
  }

  const serviceKey = encodeServiceKey(key)
  const fetched = []
  for (const year of targetYears) {
    let count = 0
    for (let month = 1; month <= 12; month++) {
      const dates = await fetchMonth(serviceKey, year, month)
      fetched.push(...dates)
      count += dates.length
    }
    if (count === 0) throw new Error(`${year}년 공휴일이 한 건도 없습니다. 아직 발표되지 않은 연도일 수 있어요.`)
    console.log(`${year}년: 공휴일 ${count}일`)
  }

  // 받지 않은 연도의 기존 데이터는 유지한다
  const yearSet = new Set(targetYears.map(String))
  const kept = readExisting().filter((d) => !yearSet.has(d.slice(0, 4)))
  const merged = [...new Set([...kept, ...fetched])].sort()
  writeFileSync(OUTPUT, `${JSON.stringify(merged, null, 2)}\n`)
  console.log(`저장했습니다: ${OUTPUT} (총 ${merged.length}일)`)
}

// 직접 실행할 때만 동작한다 (함수만 불러다 쓸 때는 실행하지 않는다)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`공휴일을 받지 못했습니다: ${error.message}`)
    process.exit(1)
  })
}

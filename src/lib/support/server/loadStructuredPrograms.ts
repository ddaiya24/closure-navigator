/**
 * AI 구조화 공고 파일을 읽는다 — 서버 전용 (node:fs).
 * src/app의 page.tsx(서버 컴포넌트)에서만 불러 화면 컴포넌트에 props로 넘긴다.
 * 브라우저 코드에 들어가면 안 되므로 '@/lib/support'(index.ts)에서 내보내지 않는다.
 *
 * 파일이 없거나, 비었거나, JSON이 깨졌거나, 모양이 달라도 예외 없이 빈 목록을 돌려준다.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parseStructuredFile, type StructuredProgramEntry } from '../logic/structuredPrograms'

/** scripts/support/structure-announcements.mjs가 쓰는 파일 */
export const STRUCTURED_FILE_PATH = path.join(process.cwd(), 'src/lib/support/data/announcements.structured.json')

/**
 * 기본 파일은 경로를 정적으로 적어 읽는다 (빌드 도구가 이 파일만 배포에 포함하도록 — 변수 경로면 프로젝트 전체를 포함한다).
 * @param filePath 다른 파일을 읽을 때만 (테스트용)
 */
function readStructuredFile(filePath?: string): Promise<string> {
  if (filePath === undefined)
    return readFile(path.join(process.cwd(), 'src/lib/support/data/announcements.structured.json'), 'utf8')
  return readFile(/*turbopackIgnore: true*/ filePath, 'utf8')
}

export async function loadStructuredPrograms(filePath?: string): Promise<StructuredProgramEntry[]> {
  let text: string
  try {
    text = await readStructuredFile(filePath)
  } catch {
    return [] // 파일 없음 — 아직 구조화한 공고가 없다
  }
  if (!text.trim()) return []
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    console.warn(`[support] ${path.basename(filePath ?? STRUCTURED_FILE_PATH)}: JSON 형식이 아니라 구조화 공고를 쓰지 않습니다`)
    return []
  }
  const { items, skipped } = parseStructuredFile(json)
  for (const reason of skipped) console.warn(`[support] 구조화 공고 건너뜀 — ${reason}`)
  return items
}

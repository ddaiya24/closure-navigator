'use client'

import { useMemo } from 'react'
import { SUPPORT_PROGRAMS } from '@/lib/support/data/programs'
import { mergePrograms, type MergedPrograms, type StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'

/** 기본값을 매번 새 배열로 만들면 결과가 매 렌더마다 바뀌어 저장 사본 갱신이 반복되므로 상수로 둔다 */
const NO_STRUCTURED: readonly StructuredProgramEntry[] = []

/**
 * 판정할 제도 목록: 직접 입력한 제도 + AI 구조화 공고 (같은 사업이면 직접 입력 우선, 공고는 최신 공고 링크로).
 * @param structured page.tsx(서버)가 파일에서 읽어 넘긴 구조화 공고. 없으면 직접 입력한 제도만
 */
export function useSupportPrograms(structured: readonly StructuredProgramEntry[] = NO_STRUCTURED): MergedPrograms {
  return useMemo(() => mergePrograms(SUPPORT_PROGRAMS, structured), [structured])
}

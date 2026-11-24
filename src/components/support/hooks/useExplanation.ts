'use client'

import { useCallback, useEffect, useState } from 'react'
import type { ProgramMatch, SupportProgram } from '@/lib/support/data/types'
import { explainCacheKey, toExplainRequest } from '@/lib/support/logic/explainAi'
import { explain, templateExplanation, type Explanation } from '@/lib/support/logic/explainer'

/* ───────── 요청 줄 세우기: 화면에 보인 카드부터 하나씩 ───────── */

/** 동시에 보내는 설명 요청 수 */
const CONCURRENCY = 1
type Task = () => Promise<void>
const queue: Task[] = []
let running = 0

function pump() {
  while (running < CONCURRENCY && queue.length > 0) {
    const task = queue.shift()!
    running++
    task().finally(() => {
      running--
      pump()
    })
  }
}

function enqueue(task: Task): () => void {
  queue.push(task)
  pump()
  // 아직 시작하지 않았으면 줄에서 뺀다 (카드가 사라지거나 판정이 바뀌었을 때)
  return () => {
    const i = queue.indexOf(task)
    if (i >= 0) queue.splice(i, 1)
  }
}

/**
 * 카드 하나의 판정 이유 문장.
 * 처음에는 템플릿 문장을 보여 주고, 카드가 화면에 보이면 요청 줄에 서서 차례가 오면 AI 문장으로 바꾼다.
 * @returns explanation과 카드 요소에 붙일 ref
 */
export function useExplanation(match: ProgramMatch, program: SupportProgram) {
  const key = explainCacheKey(toExplainRequest(match, program))
  const [state, setState] = useState<{ key: string; explanation: Explanation } | null>(null)
  const [element, setElement] = useState<Element | null>(null)
  const [seen, setSeen] = useState(false)
  // IntersectionObserver가 없는 브라우저는 처음부터 보인 것으로 친다
  const visible = seen || typeof IntersectionObserver === 'undefined'

  // 화면에 한 번이라도 보였는지 (보인 뒤에는 관찰을 멈춘다)
  useEffect(() => {
    if (!element || visible) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setSeen(true)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element, visible])

  useEffect(() => {
    if (!visible) return
    let cancelled = false
    const controller = new AbortController()
    const dequeue = enqueue(async () => {
      if (cancelled) return
      const explanation = await explain(match, program, { signal: controller.signal })
      if (!cancelled) setState({ key, explanation })
    })
    return () => {
      cancelled = true
      dequeue()
      controller.abort()
    }
    // match·program 객체만 새로 만들어지고 key가 같으면 explain()이 같은 요청을 다시 보내지 않는다 (캐시)
  }, [visible, key, match, program])

  const ref = useCallback((node: Element | null) => setElement(node), [])
  const explanation = state?.key === key ? state.explanation : templateExplanation(match, program)
  return { explanation, ref }
}

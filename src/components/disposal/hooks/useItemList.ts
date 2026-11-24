'use client'

import { useCallback, useState } from 'react'
import {
  appendAnalyzed,
  createManualItem,
  finalizeItems,
  findConfirmProblems,
  mergeItems,
  removeItem,
  updateItem,
  type AnalyzedItem,
  type ConfirmProblem,
  type DetectedItem,
  type ItemPatch,
} from '@/lib/disposal'
import { createId } from '../utils/id'

// 분석 결과 목록의 편집 상태. 확정 후에 고치면 확정이 풀린다.
export function useItemList(initialItems: DetectedItem[] = [], initialConfirmed = false) {
  const [items, setItems] = useState<DetectedItem[]>(initialItems)
  const [confirmed, setConfirmed] = useState(initialConfirmed)
  const [problems, setProblems] = useState<ConfirmProblem[]>([])

  const edit = useCallback((fn: (list: DetectedItem[]) => DetectedItem[]) => {
    setItems(fn)
    setConfirmed(false)
    setProblems([])
  }, [])

  const addAnalyzed = useCallback(
    (photoIndex: number, analyzed: AnalyzedItem[]) => edit((list) => appendAnalyzed(list, photoIndex, analyzed, createId)),
    [edit],
  )
  const update = useCallback((id: string, patch: ItemPatch) => edit((list) => updateItem(list, id, patch)), [edit])
  const remove = useCallback((id: string) => edit((list) => removeItem(list, id)), [edit])
  const merge = useCallback(
    (firstId: string, secondId: string, quantity: number) => edit((list) => mergeItems(list, firstId, secondId, quantity)),
    [edit],
  )
  const addManual = useCallback(
    (photoIndex: number) => {
      const id = createId()
      edit((list) => [...list, createManualItem(id, photoIndex)])
      return id
    },
    [edit],
  )

  const confirm = useCallback(() => {
    const found = findConfirmProblems(items)
    setProblems(found)
    if (found.length > 0) return false
    setItems(finalizeItems(items))
    setConfirmed(true)
    return true
  }, [items])

  const unlock = useCallback(() => setConfirmed(false), [])

  const clear = useCallback(() => {
    setItems([])
    setConfirmed(false)
    setProblems([])
  }, [])

  return { items, confirmed, problems, addAnalyzed, update, remove, merge, addManual, confirm, unlock, clear }
}

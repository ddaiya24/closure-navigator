'use client'

import { useEffect, useState } from 'react'
import { getDisposalItems, subscribeDisposal, type DisposalItem } from '@/lib/disposal'

/**
 * 다른 기능(재무·세금 시뮬레이터 등)에서 처분 물품 목록을 쓰는 훅.
 * 서버 렌더링과 첫 화면에서는 빈 배열이고, 브라우저에서 저장값을 읽은 뒤 채워진다. 저장이 바뀌면 다시 읽는다.
 */
export function useDisposalItems(): DisposalItem[] {
  const [items, setItems] = useState<DisposalItem[]>([])
  useEffect(() => {
    const update = () => setItems(getDisposalItems())
    update()
    return subscribeDisposal(update)
  }, [])
  return items
}

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/** 안내가 떠 있는 시간 */
const TOAST_MS = 2400

/**
 * 화면 아래 가운데에 잠깐 뜨는 작은 안내 (브라우저 alert 대신).
 * const toast = useToast()  →  toast.show('준비 중인 기능이에요')  /  <Toast message={toast.message} /> (Toast.tsx)
 */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => setMessage(null), TOAST_MS)
  }, [])

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  return { message, show }
}

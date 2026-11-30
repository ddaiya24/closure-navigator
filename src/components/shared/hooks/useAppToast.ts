'use client'

import { createContext, useContext } from 'react'

/** AppShell이 값을 넣는다 (AppShell 밖에서는 아무것도 하지 않음) */
export const AppToastContext = createContext<(message: string) => void>(() => {})

/** 화면 아래 작은 안내를 띄운다 (예: useAppToast()('준비 중인 기능이에요')) */
export function useAppToast() {
  return useContext(AppToastContext)
}

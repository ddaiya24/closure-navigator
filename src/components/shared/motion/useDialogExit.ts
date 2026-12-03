'use client'

import { useEffect, type RefObject } from 'react'

/**
 * 닫히는 중인 <dialog>가 뒤 화면을 막지 않게 한다 (2026-12-03).
 * 닫힘 효과(0.2초)가 시작되면 바로 모달을 풀고(close → 포커스가 원래 자리로) 모달이 아닌 상태(show)로 남겨
 * 사라지는 모습만 보여 준다. 그동안 뒤 화면의 버튼·입력은 바로 쓸 수 있다 (늦게 눌리지 않게).
 * 모양은 motion.css의 .motion-dialog[data-exiting='true'] (화면 가운데 고정, 클릭 통과).
 */
export function useDialogExit(ref: RefObject<HTMLDialogElement | null>, exiting: boolean, onReleased?: () => void) {
  useEffect(() => {
    const dialog = ref.current
    if (!exiting || !dialog?.open) return
    dialog.close()
    dialog.show()
    onReleased?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exiting])
}

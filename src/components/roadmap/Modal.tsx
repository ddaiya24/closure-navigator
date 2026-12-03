import { useEffect, useRef, type ReactNode } from 'react'
import { useDialogExit } from '@/components/shared/motion'

interface ModalProps {
  /** 화면 읽기 프로그램용 제목 id (모달 안의 제목 요소 id) */
  labelledBy: string
  /**
   * panel: 데스크톱에서는 오른쪽 패널, 모바일에서는 아래에서 올라오는 시트
   * dialog: 가운데 작은 창
   */
  variant: 'panel' | 'dialog'
  onClose: () => void
  children: ReactNode
  /** 닫히는 중 (useExitPresence) — 0.2초 닫힘 효과 뒤 사라진다 */
  exiting?: boolean
}

/**
 * 직접 만든 모달 (브라우저 alert/confirm 대신 사용).
 * 네이티브 <dialog>의 showModal()을 써서 Esc로 닫기, 뒤 화면 막기, 닫은 뒤 포커스 되돌리기를 브라우저에 맡긴다.
 * 열려 있는 동안만 렌더링한다: {open && <Modal ... />}
 * 닫힘 효과(0.2초)를 보이려면 useExitPresence로 잠깐 더 그리면서 exiting을 넘긴다 (2026-12-03)
 */
export function Modal({ labelledBy, variant, onClose, children, exiting = false }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  const previousFocus = useRef<HTMLElement | null>(null)
  // 닫힘 효과가 시작되면 바로 모달을 풀고 원래 자리로 포커스를 돌려준다
  useDialogExit(ref, exiting, () => {
    if (previousFocus.current?.isConnected) previousFocus.current.focus()
  })
  useEffect(() => {
    const dialog = ref.current
    // 닫을 때 원래 자리로 포커스를 돌려준다 (Safari처럼 브라우저가 해 주지 않는 경우 대비)
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (dialog && !dialog.open) {
      dialog.showModal()
      // 스크롤 영역이 먼저 포커스를 받지 않도록, 첫 번째 버튼(보통 닫기)에 포커스를 준다
      dialog.querySelector<HTMLElement>('button, [href], input, select')?.focus()
    }
    return () => {
      const wasModal = dialog?.matches(':modal') ?? false
      dialog?.close()
      if (wasModal && previousFocus.current?.isConnected) previousFocus.current.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className={`rm-modal rm-modal--${variant} motion-dialog`}
      data-exiting={exiting ? 'true' : undefined}
      aria-labelledby={labelledBy}
      // Esc: 브라우저가 바로 닫지 않게 막고, 상태를 통해 닫는다
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // 바깥(어두운 배경)을 누르면 닫는다
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="rm-modal__content">{children}</div>
    </dialog>
  )
}

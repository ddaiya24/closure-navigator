import { useEffect, useRef, type ReactNode } from 'react'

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
}

/**
 * 직접 만든 모달 (브라우저 alert/confirm 대신 사용).
 * 네이티브 <dialog>의 showModal()을 써서 Esc로 닫기, 뒤 화면 막기, 닫은 뒤 포커스 되돌리기를 브라우저에 맡긴다.
 * 열려 있는 동안만 렌더링한다: {open && <Modal ... />}
 */
export function Modal({ labelledBy, variant, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    // 닫을 때 원래 자리로 포커스를 돌려준다 (Safari처럼 브라우저가 해 주지 않는 경우 대비)
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (dialog && !dialog.open) {
      dialog.showModal()
      // 스크롤 영역이 먼저 포커스를 받지 않도록, 첫 번째 버튼(보통 닫기)에 포커스를 준다
      dialog.querySelector<HTMLElement>('button, [href], input, select')?.focus()
    }
    return () => {
      dialog?.close()
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className={`rm-modal rm-modal--${variant}`}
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

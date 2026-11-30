import { Check, Ellipsis } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ITEM_STATUS_LABELS, type ItemStatus } from '@/lib/roadmap/logic/progress'
import { MENU_STATUSES, nextMenuStatus } from '@/lib/roadmap/logic/quickStatus'

interface StatusMenuProps {
  title: string
  status: ItemStatus
  onChange: (status: ItemStatus) => void
}

/**
 * 할 일 줄 오른쪽의 '⋯' 버튼과 메뉴: '진행 중'·'해당 없음'을 고른다 (2026-11-30, 상태 드롭다운 대신).
 * 지금 상태를 다시 고르면 해제되어 '미완료'로 돌아간다. 네 가지를 모두 고르는 선택은 상세 패널에 있다.
 * 키보드: Enter·Space로 열기, ↑↓로 이동, Esc로 닫고 버튼으로 돌아가기, Tab으로 나가면 닫힘.
 */
export function StatusMenu({ title, status, onChange }: StatusMenuProps) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!open) return
    // 열리면 지금 상태(없으면 첫 항목)에 포커스
    const current = MENU_STATUSES.indexOf(status as (typeof MENU_STATUSES)[number])
    itemRefs.current[Math.max(current, 0)]?.focus()
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
    // 열릴 때 한 번만 포커스를 옮긴다 (상태가 바뀌면 메뉴는 닫힌다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  const onMenuKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = itemRefs.current.filter((item): item is HTMLButtonElement => item !== null)
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      items[(index + step + items.length) % items.length]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="rm-menu-wrap">
      <button
        ref={buttonRef}
        type="button"
        className="rm-more"
        aria-label={`${title} 상태 더보기`}
        title="진행 중 · 해당 없음"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <Ellipsis size={20} strokeWidth={2} aria-hidden="true" />
      </button>
      {open && (
        <ul id={menuId} role="menu" aria-label={`${title} 상태`} className="rm-menu" onKeyDown={onMenuKey}>
          {MENU_STATUSES.map((option, i) => {
            const selected = status === option
            return (
              <li key={option} role="none">
                <button
                  ref={(node) => {
                    itemRefs.current[i] = node
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  tabIndex={-1}
                  className="rm-menu__item"
                  onClick={() => {
                    close(true)
                    onChange(nextMenuStatus(status, option))
                  }}
                >
                  <span className="rm-menu__mark" aria-hidden="true">
                    {selected && <Check size={16} strokeWidth={2.25} />}
                  </span>
                  {ITEM_STATUS_LABELS[option]}
                  {selected && <span className="rm-menu__hint">누르면 해제</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

/**
 * 오른쪽 아래 '맨 위로' 버튼 (2026-11-30). 페이지가 화면 두 배보다 길고, 화면 한 번 이상 내려왔을 때만 보인다.
 * 좁은 화면에서는 앱 하단 탭 바 위에 뜬다 (roadmap.css).
 */
export function ScrollTopButton() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const long = document.documentElement.scrollHeight > window.innerHeight * 2
      setVisible(long && window.scrollY > window.innerHeight)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  if (!visible) return null

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <button type="button" className="rm-to-top" onClick={toTop} aria-label="맨 위로" title="맨 위로">
      <ArrowUp size={20} strokeWidth={2} aria-hidden="true" />
    </button>
  )
}

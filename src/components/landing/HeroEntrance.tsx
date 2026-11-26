'use client'

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { HeroEntranceContext } from './heroEntranceContext'
import './heroEntrance.css'

/** 같은 탭에서 등장 애니메이션을 이미 봤는지 (sessionStorage) */
const SEEN_KEY = 'closure-navigator:landing-hero-entered:v1'

/**
 * 이 모듈에서 HeroEntrance가 한 번이라도 그려졌는지.
 * 첫 페이지 로드(서버 HTML을 이어받는 hydration)에서는 false → 서버 HTML과 같게 등장 애니메이션을 그대로 둔다.
 * 같은 탭에서 다른 화면에 갔다가 돌아와 다시 그려질 때만 true → sessionStorage를 보고 건너뛴다.
 * (새로고침은 새 페이지 로드라 다시 올라온다)
 */
let renderedBefore = false

/** 홈 머리 띠의 글자·폰을 감싸 등장 애니메이션을 건너뛸지 정한다 (클래스 hero-entered) */
export function HeroEntrance({ className, children }: { className?: string; children: ReactNode }) {
  const [seen] = useState(() => renderedBefore && readSeen())
  const devScene = useSyncExternalStore(noopSubscribe, hasDevScene, () => false)
  const skipped = seen || devScene

  useEffect(() => {
    renderedBefore = true
  }, [])

  return (
    <HeroEntranceContext.Provider value={{ skipped, markSeen }}>
      <div className={`${className ?? ''} ${skipped ? 'hero-entered' : ''}`}>{children}</div>
    </HeroEntranceContext.Provider>
  )
}

function readSeen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    // 저장소를 쓸 수 없으면 그냥 등장 애니메이션을 보여 준다
    return false
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // 기록하지 못해도 동작에는 문제없다 (다음에 다시 올라올 뿐)
  }
}

function noopSubscribe() {
  return () => {}
}

/** 개발 모드에서 ?previewScene 쿼리를 쓰면 등장 애니메이션을 건너뛴다 (프로덕션은 늘 false) */
function hasDevScene() {
  if (process.env.NODE_ENV === 'production') return false
  return new URLSearchParams(window.location.search).has('previewScene')
}

'use client'

import { useId } from 'react'
import type { FeatureIconVariant } from './featureIconData'
import s from './FeatureIcon.module.css'

/**
 * 기능 소개 카드의 움직이는 아이콘. 각 기능이 하는 일을 움직임으로 보여 준다.
 * - roadmap: 이어진 원 3개가 왼쪽부터 채워짐 (절차를 차례로 진행)
 * - support: 떨어진 원 2개가 겹치고 겹친 곳만 채워짐 (내 조건과 제도 조건이 맞는 곳)
 * - calendar: 강조 칸이 날짜 격자를 따라 이동해 마감일에 멈춤
 * - community: 흩어진 원 3개가 가운데로 모임 (사장님들이 모이는 곳)
 * - finance: 막대 3개가 자라남 (계산 결과)
 * - disposal: 상자 3개가 위에서 떨어져 쌓임 (물품 정리)
 *
 * active가 false면 시작 상태, true가 되면 끝 상태로 움직인다 (CSS transition/keyframes).
 * 움직임 줄이기 설정이면 active와 상관없이 끝 상태로 보인다 (FeatureIcon.module.css).
 * 처음부터 다시 재생하려면 부모가 key를 바꿔 새로 그린다 (useIconPlayback).
 * 장식이라 화면 읽기 프로그램에는 숨긴다 (카드 제목이 뜻을 전한다).
 */
interface FeatureIconProps {
  variant: FeatureIconVariant
  active: boolean
  size?: number
}

export function FeatureIcon({ variant, active, size = 120 }: FeatureIconProps) {
  // useId 값에는 url(#…)에서 쓸 수 없는 글자가 섞일 수 있어 걸러 낸다
  const clipId = `fi-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg
      className={s.icon}
      data-active={active ? 'true' : 'false'}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {renderVariant(variant, clipId)}
    </svg>
  )
}

function renderVariant(variant: FeatureIconVariant, clipId: string) {
  switch (variant) {
    case 'roadmap':
      return (
        <>
          <line className={`${s.rmLink} ${s.rmLink1}`} x1="37.75" y1="60" x2="46.25" y2="60" />
          <line className={`${s.rmLink} ${s.rmLink2}`} x1="73.75" y1="60" x2="82.25" y2="60" />
          <circle className={`${s.rmDot} ${s.rmDot1}`} cx="24" cy="60" r="13" />
          <circle className={`${s.rmDot} ${s.rmDot2}`} cx="60" cy="60" r="13" />
          <circle className={`${s.rmDot} ${s.rmDot3}`} cx="96" cy="60" r="13" />
        </>
      )

    case 'support':
      // 끝 위치: 왼쪽 원 중심 48, 오른쪽 원 중심 72 (시작은 각각 18만큼 바깥)
      return (
        <>
          <defs>
            <clipPath id={clipId}>
              <circle cx="48" cy="60" r="26" />
            </clipPath>
          </defs>
          <circle className={`${s.spLeft} ${s.pale}`} cx="48" cy="60" r="26" />
          <circle className={`${s.spRight} ${s.pale}`} cx="72" cy="60" r="26" fillOpacity="0.6" />
          <circle className={s.spOverlap} cx="72" cy="60" r="26" clipPath={`url(#${clipId})`} />
        </>
      )

    case 'calendar': {
      // 24×24 칸, 간격 8: 칸 왼쪽 위 = 16 + 32 × 순서
      const cells = []
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          cells.push(
            <rect key={`${row}-${col}`} className={s.calCell} x={16 + col * 32} y={16 + row * 32} width="24" height="24" rx="6" />,
          )
        }
      }
      return (
        <>
          {cells}
          <rect className={s.calMark} x="16" y="16" width="24" height="24" rx="6" />
        </>
      )
    }

    case 'community':
      // 끝 위치에서 서로 살짝 겹친다 (중심 사이 거리 약 33, 반지름 20)
      return (
        <>
          <circle className={s.cmRight} cx="77" cy="68" r="20" />
          <circle className={s.cmLeft} cx="43" cy="68" r="20" />
          <circle className={s.cmTop} cx="60" cy="40" r="20" />
        </>
      )

    case 'finance':
      return (
        <>
          <rect className={`${s.fnBar} ${s.fnBar1}`} x="27" y="68" width="18" height="28" rx="6" />
          <rect className={`${s.fnBar} ${s.fnBar2}`} x="51" y="48" width="18" height="48" rx="6" />
          <rect className={`${s.fnBar} ${s.fnBar3} ${s.fnBarTall}`} x="75" y="28" width="18" height="68" rx="6" />
          <line className={s.line} x1="16" y1="96.75" x2="104" y2="96.75" />
        </>
      )

    case 'disposal':
      // 아래가 가장 크고, 위로 갈수록 작아지며 오른쪽으로 비켜 쌓인다
      return (
        <>
          <line className={s.line} x1="10" y1="102.75" x2="110" y2="102.75" />
          <rect className={`${s.dpBox} ${s.dpBottom}`} x="16" y="78" width="60" height="24" rx="6" />
          <rect className={`${s.dpBox} ${s.dpMiddle} ${s.pale}`} x="36.75" y="52.75" width="46.5" height="22.5" rx="6" />
          <rect className={`${s.dpBox} ${s.dpTop}`} x="56" y="26" width="36" height="24" rx="6" />
        </>
      )
  }
}

import type { ReactNode } from 'react'
import s from './skeleton.module.css'
import { CARD_MIN_HEIGHT } from './cardHeights'
import { Card } from './ui'

/** 회색(초록 카드 안에서는 반투명 흰색) 둥근 블록 */
function Bone({ className = '', dark = false, box = false }: { className?: string; dark?: boolean; box?: boolean }) {
  return <span aria-hidden="true" className={`${s.bone} ${dark ? s.onDark : ''} ${box ? s.box : ''} ${className}`} />
}

/** 카드 제목 줄 자리: 제목 블록 + 오른쪽 위 ↗ 버튼 자리 */
function HeadBones({ dark = false, children }: { dark?: boolean; children?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <Bone dark={dark} className="mt-0.5 h-5 w-36" />
        {children}
      </div>
      <Bone dark={dark} className="size-9 shrink-0" />
    </div>
  )
}

/**
 * 대시보드 로딩 스켈레톤 (2026-12-01). 브라우저 저장소를 읽기 전(서버 렌더링 포함)에 실제 카드 자리에 그린다.
 * 카드 모양·최소 높이(CARD_MIN_HEIGHT)·배치는 실제 카드와 같고, 제목·숫자·막대·표 줄 자리에 둥근 블록을 둔다.
 * 머리글의 버튼(알림·진단 정보 수정·로그아웃)은 데이터와 상관없어 실제 버튼을 그대로 받는다.
 */
export function DashboardSkeleton({ actions, twoLineGreeting }: { actions: ReactNode; twoLineGreeting: boolean }) {
  return (
    <main className="flex min-w-0 flex-1 flex-col gap-5" aria-busy="true">
      <p role="status" className="sr-only">
        대시보드를 불러오는 중이에요
      </p>

      <section aria-label="대시보드 머리글" className="flex flex-wrap items-center justify-between gap-4 pt-1">
        {/* 인사 문구: 넓은 화면은 한 줄, 좁은 화면은 진단 정보가 있으면 실제 문구처럼 두 줄 */}
        {/* 줄 높이는 실제 글자와 같게(제목 35·40px, 설명 20px) 두고 그 안에 블록을 가운데 놓는다 */}
        <div className="flex flex-col gap-1" aria-hidden="true">
          <div>
            <div className="flex h-[35px] items-center lg:h-10">
              <Bone className="h-[26px] w-[min(380px,72vw)] lg:h-[30px]" />
            </div>
            {twoLineGreeting && (
              <div className="flex h-[35px] items-center lg:hidden">
                <Bone className="h-[26px] w-28" />
              </div>
            )}
          </div>
          <div className="flex h-5 items-center">
            <Bone className="h-4 w-56" />
          </div>
        </div>
        {actions}
      </section>

      <section aria-hidden="true" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 1. 나의 폐업 로드맵 (초록 카드는 그대로, 블록만 반투명 흰색) */}
        <Card tone="dark" skeleton className={`${CARD_MIN_HEIGHT.summary} justify-between gap-5`}>
          <HeadBones dark>
            <Bone dark className="h-6 w-44" />
          </HeadBones>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-end justify-between gap-2">
              <Bone dark className="h-11 w-24 rounded-[12px]" />
              <Bone dark className="h-4 w-32" />
            </div>
            <Bone dark className="h-2.5 w-full" />
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-white/15 pt-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Bone dark className="h-3 w-14" />
                <Bone dark className="h-6 w-7" />
              </div>
            ))}
          </div>
        </Card>

        {/* 2. 예상 정산 잔액 */}
        <Card skeleton className={`${CARD_MIN_HEIGHT.summary} justify-between`}>
          <HeadBones>
            <Bone className="h-5 w-20" />
          </HeadBones>
          <div className="flex flex-col gap-2">
            <Bone className="h-8 w-48 rounded-[10px]" />
            <Bone className="h-3 w-60 max-w-full" />
          </div>
          {/* 날짜가 정해진 현금 이동이 없을 때(가장 흔함)의 안내 한 줄 높이 */}
          <Bone box className="h-10 w-full" />
          <div className="flex flex-col gap-3">
            <Bone className="h-3 w-40" />
            <div className="grid grid-cols-2 gap-2">
              <Bone className="h-10" />
              <Bone className="h-10" />
            </div>
          </div>
        </Card>

        {/* 3. 받을 수 있는 지원금 */}
        <Card skeleton className={`${CARD_MIN_HEIGHT.summary} justify-between`}>
          <HeadBones />
          <div className="flex flex-col gap-2.5">
            <Bone className="h-8 w-40 rounded-[10px]" />
            <div className="flex gap-2">
              <Bone className="h-6 w-24" />
              <Bone className="h-6 w-20" />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 border-y border-line py-2.5">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <Bone className="h-4 w-44" />
                <Bone className="h-4 w-20" />
              </div>
            ))}
          </div>
          <Bone className="h-4 w-48" />
        </Card>
      </section>

      <section aria-hidden="true" className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
        {/* 4. 다가오는 일정 (표 머리 + 다섯 줄) */}
        <Card skeleton className={`${CARD_MIN_HEIGHT.schedule} lg:col-span-2`}>
          <HeadBones>
            <Bone className="h-4 w-64 max-w-full" />
          </HeadBones>
          <div className="flex flex-col">
            <div className="flex items-center gap-6 border-b border-line py-3.5">
              <Bone className="h-3 w-10" />
              <Bone className="ml-auto h-3 w-10 sm:ml-[30%]" />
              <Bone className="hidden h-3 w-10 sm:block" />
              <Bone className="hidden h-3 w-10 sm:block" />
              <Bone className="ml-auto hidden h-3 w-10 sm:block" />
            </div>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-6 border-b border-line py-[17px] last:border-b-0">
                <Bone className={`h-4 ${i % 2 ? 'w-32' : 'w-40'}`} />
                <Bone className="ml-auto h-4 w-24 sm:ml-[calc(30%-10rem)]" />
                <Bone className="hidden h-5 w-16 sm:block" />
                <Bone className="hidden h-4 w-14 sm:block" />
                <Bone className="ml-auto hidden h-4 w-12 sm:block" />
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          {/* 5. 물품 정리 (다섯 단계 점 + 숫자 두 개) */}
          <Card skeleton className={CARD_MIN_HEIGHT.disposal}>
            <HeadBones />
            <div className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-5 justify-items-center">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Bone key={i} className="size-3.5" />
                ))}
              </div>
              <div className="grid grid-cols-5 justify-items-center">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Bone key={i} className="h-3 w-10" />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-line pt-3">
              {[0, 1].map((i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <Bone className="h-3 w-16" />
                  <Bone className="h-6 w-24" />
                </div>
              ))}
            </div>
          </Card>

          {/* 6. 커뮤니티 최근 글 (글 세 개) */}
          <Card skeleton className={`${CARD_MIN_HEIGHT.community} flex-1 justify-between`}>
            <HeadBones />
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <Bone className="h-5 w-10" />
                  <Bone className={`h-4 ${i === 1 ? 'w-40' : 'w-48'} max-w-[60%]`} />
                  <Bone className="ml-auto h-3 w-12" />
                </div>
              ))}
            </div>
            <Bone className="h-4 w-24" />
          </Card>
        </div>
      </section>
    </main>
  )
}

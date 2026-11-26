import type { ReactNode } from 'react'
import s from './preview.module.css'

/**
 * 휴대폰 프레임 (CSS로 직접 그림). 특정 제조사 제품을 본뜨지 않은 단순한 모양:
 * 짙은 테두리 10px · 모서리 48px · 화면 위 가운데 알약 모양 카메라 홈 · 오른쪽 옆 얇은 버튼 하나. 로고·반사광 없음.
 * 화면 비율 9:19.5, 바깥 너비 넓은 화면 300px / 좁은 화면 260px.
 * children은 가로 280 × 세로 607px 기준으로 그리면 폰 크기에 맞춰 줄어든다.
 * 장식이라 화면 읽기 프로그램에는 숨긴다.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className={s.phone} aria-hidden="true">
      <span className={s.sideButton} />
      <div className={s.screen}>
        <div className={s.canvas}>
          {children}
          <span className={s.camera} />
        </div>
      </div>
    </div>
  )
}

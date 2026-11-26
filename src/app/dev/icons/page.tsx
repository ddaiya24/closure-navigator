import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { FeatureIconGallery } from '@/components/landing'

/** 개발 확인용: 기능 카드 아이콘 6개 변형. 프로덕션 빌드에서는 404 */
export const metadata: Metadata = { title: '아이콘 확인 (개발용)', robots: { index: false } }

export default function DevIconsPage() {
  if (process.env.NODE_ENV === 'production') notFound()

  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-section-title text-ink">기능 카드 아이콘 (개발용)</h1>
        <p className="text-sm text-ink-muted">
          운영체제의 &lsquo;동작 줄이기&rsquo;를 켜면 모든 아이콘이 끝 상태로 고정되는지 함께 확인하세요
        </p>
      </div>
      <FeatureIconGallery />
    </main>
  )
}

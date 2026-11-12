import { RoadmapPlaceholder } from './components/RoadmapPlaceholder'

export function RoadmapPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-bold">폐업 로드맵</h1>
      <p className="mb-6 text-gray-600">폐업 예정일을 기준으로 해야 할 일과 마감일을 순서대로 안내합니다.</p>
      <RoadmapPlaceholder />
    </main>
  )
}

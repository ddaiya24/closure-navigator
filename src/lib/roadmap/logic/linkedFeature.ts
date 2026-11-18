import { ROUTES } from '@/lib/shared/routes'
import type { LinkedFeature } from '../data/types'

/** 연결된 기능의 화면 이름 (주소는 routes.ts에서만 가져온다) */
const FEATURE_NAMES: Record<LinkedFeature, string> = {
  simulator: '재무·세금 시뮬레이터',
  taxGuide: '세금 신고 가이드',
  disposal: '처분 물품 정리',
  supportMatching: '지원제도 매칭',
}

export interface LinkedFeatureTarget {
  /** 이동할 주소 (src/lib/shared/routes.ts의 값) */
  path: string
  /** 기능 이름 */
  name: string
  /** 버튼 문구: '○○로 이동' / '○○으로 이동' */
  buttonLabel: string
}

/** 마지막 글자에 받침이 있으면(ㄹ 받침 제외) '으로', 아니면 '로' */
function withRo(word: string): string {
  const last = word.charCodeAt(word.length - 1)
  const isHangul = last >= 0xac00 && last <= 0xd7a3
  const batchim = isHangul ? (last - 0xac00) % 28 : 0
  return batchim === 0 || batchim === 8 ? `${word}로` : `${word}으로`
}

/** 항목의 linkedFeature로 이동할 주소와 버튼 문구를 만든다 */
export function getLinkedFeatureTarget(feature: LinkedFeature): LinkedFeatureTarget {
  const name = FEATURE_NAMES[feature]
  return { path: ROUTES[feature], name, buttonLabel: `${withRo(name)} 이동` }
}

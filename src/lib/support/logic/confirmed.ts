/**
 * 사용자가 확정한 지원제도 반영 (순수 함수, 브라우저 API 없음).
 * '확인 필요' 제도 중 사용자가 '지원제도 확정'을 누른 제도는 '받을 수 있음'과 똑같이 다룬다.
 * 지원제도 화면·로드맵·캘린더·대시보드·재무 시뮬레이터가 모두 이 함수를 거친 판정 결과를 쓴다.
 */
import type { ProgramMatch } from '../data/types'
import type { MatchGroups } from './match'

/**
 * 확정한 제도를 'check'에서 'eligible'로 옮긴다 (verdict도 'eligible', confirmedByUser: true).
 * 'eligible'·'ineligible'인 제도는 확정 목록에 있어도 바꾸지 않는다. 순서는 원래 'eligible' 뒤에 확정한 제도.
 * @param confirmedIds 확정한 제도 id (store/confirmedStore)
 */
export function applyConfirmed(groups: MatchGroups, confirmedIds: readonly string[]): MatchGroups {
  if (confirmedIds.length === 0) return groups
  const confirmed = new Set(confirmedIds)
  const moved: ProgramMatch[] = []
  const check: ProgramMatch[] = []
  for (const match of groups.check) {
    if (confirmed.has(match.programId)) moved.push({ ...match, verdict: 'eligible', confirmedByUser: true })
    else check.push(match)
  }
  if (moved.length === 0) return groups
  return { eligible: [...groups.eligible, ...moved], check, ineligible: groups.ineligible }
}

/** 판정 이유 문장용: 사용자가 확정한 판정은 원래 판정('check')으로 되돌린다 */
export function originalMatch(match: ProgramMatch): ProgramMatch {
  if (!match.confirmedByUser) return match
  const { confirmedByUser: _confirmed, ...rest } = match
  return { ...rest, verdict: 'check' }
}

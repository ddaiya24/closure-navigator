// 사진 기능 로직의 공개 API (React에 의존하지 않는다)
export type {
  AnalyzedItem,
  AnalyzeRequest,
  AnalyzeResponse,
  Box,
  Confidence,
  DetectedItem,
  PriceEstimate,
  PriceSample,
} from './types'
export * from './config'
export { normalizeBox, normalizeDetections } from './logic/normalizeDetections'
export {
  appendAnalyzed,
  boxPhotoIndex,
  createManualItem,
  findConfirmProblems,
  finalizeItems,
  mergeItems,
  removeItem,
  updateItem,
  MAX_SCORE,
  MIN_SCORE,
  type ConfirmProblem,
  type ItemPatch,
} from './logic/itemList'

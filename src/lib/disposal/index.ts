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
export type { PriceRequest, PriceResponse } from './types'
export {
  conditionFactor,
  estimatePrice,
  isOtherProduct,
  pickPopular,
  recommendPrice,
  trimmedMean,
  type EstimateInput,
} from './logic/pricing'
export { findReferencePrice, REFERENCE_PRICES, type ReferencePrice } from './data/referencePrices'
export { DISPOSAL_STORAGE_KEY, getCachedSamples, normalizeQuery, saveCachedSamples } from './store/disposalStore'
export type { ListingItemInput, ListingRequest, ListingResponse, SaleDraft } from './types'
export { allowedNumbers, extractNumbers, findUnknownNumbers } from './listing/numbers'
export { buildSaleDraft, saveSaleDraft } from './integrations/communityDraft'

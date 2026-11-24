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
export {
  addAnalysisUsage,
  clearDisposalData,
  DISPOSAL_CHANGE_EVENT,
  DISPOSAL_STORAGE_KEY,
  getAnalysisUsage,
  getCachedSamples,
  getRemainingAnalyses,
  loadSession,
  localDateString,
  MAX_STORAGE_CHARS,
  normalizeQuery,
  saveCachedSamples,
  saveSession,
  stripPhotos,
  subscribeDisposal,
  type SaveResult,
} from './store/disposalStore'
export type { ListingItemInput, ListingRequest, ListingResponse, SaleDraft } from './types'
export { allowedNumbers, extractNumbers, findUnknownNumbers } from './listing/numbers'
export { buildSaleDraft, saveSaleDraft } from './integrations/communityDraft'
export type {
  DisposalItem,
  DisposalSession,
  SaleRecord,
  SaleStatus,
  StoredAnalysisStatus,
  StoredPhoto,
} from './types'
export { toDisposalItems } from './logic/toDisposalItems'

export { getDisposalItems } from './integrations/finance'

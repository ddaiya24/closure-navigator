// 사진 축소 유틸. Vercel 요청 본문 한도(4.5MB) 안에 들도록 브라우저에서 줄인 뒤 1장씩 보낸다.
// 박스 좌표는 여기서 만든 축소 사진(width·height) 기준 픽셀 좌표로 받는다.

export const MAX_LONG_EDGE = 1568
export const JPEG_QUALITY = 0.85

export interface ResizedImage {
  /** 'data:' 접두사를 뺀 JPEG base64 (API로 보내는 값) */
  base64: string
  /** 미리보기용 data URL */
  dataUrl: string
  mediaType: 'image/jpeg'
  /** 축소 후 가로·세로 (EXIF 회전 반영) */
  width: number
  height: number
  /** 축소 후 JPEG 바이트 수 */
  bytes: number
}

/** 긴 변이 maxLongEdge를 넘으면 비율을 유지해 줄인 크기. 작은 사진은 키우지 않는다. */
export function fitWithin(
  width: number,
  height: number,
  maxLongEdge = MAX_LONG_EDGE,
): { width: number; height: number } {
  const longEdge = Math.max(width, height)
  if (longEdge <= maxLongEdge) return { width, height }
  const scale = maxLongEdge / longEdge
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** base64 문자열이 나타내는 실제 바이트 수 */
export function base64ByteLength(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.floor((base64.length * 3) / 4) - padding
}

type Drawable = { source: CanvasImageSource; width: number; height: number; close: () => void }

// EXIF 회전을 반영해 디코딩한다. createImageBitmap의 imageOrientation 'from-image'를 먼저 쓰고,
// 지원하지 않는 브라우저는 <img>로 디코딩한다(<img>는 기본으로 EXIF 회전을 반영한다).
async function decode(file: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() }
    } catch {
      // 아래 <img> 방식으로 다시 시도
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

/** 사진을 긴 변 1568px, JPEG 품질 0.85로 줄인다. */
export async function resizeImage(file: Blob): Promise<ResizedImage> {
  const image = await decode(file)
  try {
    const { width, height } = fitWithin(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas 2d context를 만들 수 없습니다')
    // 투명 PNG가 JPEG에서 검게 나오지 않도록 흰 배경을 깐다
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image.source, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY)
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
    return { base64, dataUrl, mediaType: 'image/jpeg', width, height, bytes: base64ByteLength(base64) }
  } finally {
    image.close()
  }
}

/** 사진(data URL)에서 rect 영역만 잘라 JPEG data URL로 만든다. 대표 사진용 */
export async function cropImage(
  dataUrl: string,
  rect: { x: number; y: number; width: number; height: number },
  quality = 0.9,
): Promise<string> {
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = rect.width
  canvas.height = rect.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas 2d context를 만들 수 없습니다')
  ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height)
  return canvas.toDataURL('image/jpeg', quality)
}

/** data URL → Blob (사진 저장·공유용) */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return res.blob()
}

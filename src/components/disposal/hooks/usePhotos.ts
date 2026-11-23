'use client'

import { useCallback, useRef, useState } from 'react'
import { resizeImage, type ResizedImage } from '../utils/image'

export const MAX_PHOTOS = 4

export interface Photo extends ResizedImage {
  id: string
  fileName: string
  originalBytes: number
}

// crypto.randomUUID는 보안 연결(https·localhost)에서만 있다. 같은 와이파이의 http 주소로 열 때를 위해 대체 값을 쓴다.
let fallbackSeq = 0
function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  fallbackSeq += 1
  return `photo-${Date.now().toString(36)}-${fallbackSeq}-${Math.random().toString(36).slice(2, 8)}`
}

// 업로드한 사진을 1장씩 줄여서 목록에 담는다. 최대 4장.
export function usePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [processing, setProcessing] = useState(0)
  const [error, setError] = useState<string | null>(null)
  // 연속으로 고를 때도 4장을 넘지 않도록, 처리 중인 장수까지 포함해 센다
  const reserved = useRef(0)

  const addFiles = useCallback(async (files: File[]) => {
    setError(null)
    const images = files.filter((file) => file.type === '' || file.type.startsWith('image/'))
    const messages: string[] = []
    if (images.length < files.length) {
      messages.push('사진이 아닌 파일은 뺐어요. 사진 파일만 골라 주세요.')
    }

    const room = MAX_PHOTOS - reserved.current
    const accepted = images.slice(0, Math.max(0, room))
    if (images.length > accepted.length) {
      messages.push(`사진은 최대 ${MAX_PHOTOS}장까지 올릴 수 있어요. 다른 사진으로 바꾸려면 기존 사진을 지운 뒤 다시 골라 주세요.`)
    }
    reserved.current += accepted.length
    setProcessing((n) => n + accepted.length)

    let failed = 0
    // 큰 사진을 한꺼번에 디코딩하면 휴대폰 메모리가 부족할 수 있어 1장씩 처리한다
    for (const file of accepted) {
      try {
        const resized = await resizeImage(file)
        // id는 상태 업데이트 함수 밖에서 만든다(안에서 오류가 나면 try가 잡지 못하고 화면이 멈춘다)
        const photo: Photo = { ...resized, id: createId(), fileName: file.name, originalBytes: file.size }
        setPhotos((prev) => [...prev, photo])
      } catch {
        failed += 1
        reserved.current -= 1
      } finally {
        setProcessing((n) => n - 1)
      }
    }
    if (failed > 0) {
      messages.push(`사진 ${failed}장을 열지 못했어요. JPG나 PNG 사진으로 다시 골라 주세요.`)
    }
    if (messages.length > 0) setError(messages.join(' '))
  }, [])

  const removePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const next = prev.filter((photo) => photo.id !== id)
      reserved.current -= prev.length - next.length
      return next
    })
    setError(null)
  }, [])

  return { photos, processing, error, addFiles, removePhoto }
}

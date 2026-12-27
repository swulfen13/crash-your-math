export const MAX_EDGE = 1280

export function fitWithin(w: number, h: number, max = MAX_EDGE): { w: number; h: number } {
  const longest = Math.max(w, h)
  if (longest <= max) return { w, h }
  const scale = max / longest
  return { w: Math.round(w * scale), h: Math.round(h * scale) }
}

function stripPrefix(dataUrl: string): string {
  return dataUrl.slice(dataUrl.indexOf(',') + 1)
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(stripPrefix(String(r.result)))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

/** Downscale a photo in the browser so uploads stay far below Vercel's 4.5 MB body limit. */
export async function resizeImage(file: Blob, max = MAX_EDGE): Promise<{ base64: string; mimeType: 'image/jpeg'; previewUrl: string }> {
  const bitmap = await createImageBitmap(file)
  const { w, h } = fitWithin(bitmap.width, bitmap.height, max)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
  return { base64: stripPrefix(dataUrl), mimeType: 'image/jpeg', previewUrl: dataUrl }
}

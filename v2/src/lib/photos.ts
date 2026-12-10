const COTE_MAX = 1600
const QUALITE = 0.8

/** Réduit une photo (côté long 1600 px) et la ré-encode en JPEG. */
export async function compresser(source: Blob | HTMLVideoElement): Promise<Blob> {
  let img: CanvasImageSource
  let w: number
  let h: number
  if (source instanceof Blob) {
    const bmp = await createImageBitmap(source)
    img = bmp
    w = bmp.width
    h = bmp.height
  } else {
    img = source
    w = source.videoWidth
    h = source.videoHeight
  }
  const k = Math.min(1, COTE_MAX / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('compression'))), 'image/jpeg', QUALITE),
  )
}

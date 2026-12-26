import type { Worker } from 'tesseract.js'
import { extrairePlaques } from './plaque.ts'

/** Moteur de lecture embarqué, servi par l'app (dossier ocr/) : chargé à la première lecture, puis gardé hors-ligne. */
let moteur: Promise<Worker> | null = null

export function chargerOcr(): Promise<Worker> {
  moteur ??= (async () => {
    const { createWorker, OEM, PSM } = await import('tesseract.js')
    const base = `${import.meta.env.BASE_URL}ocr`
    const w = await createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: `${base}/worker.min.js`,
      corePath: base,
      langPath: base,
      gzip: true,
      workerBlobURL: false,
    })
    await w.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- ',
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    })
    return w
  })().catch((e) => {
    moteur = null
    throw e
  })
  return moteur
}

/** Agrandit et passe en niveaux de gris contrastés : Tesseract lit mieux une plaque large et nette. */
function preparer(source: CanvasImageSource, sx: number, sy: number, sw: number, sh: number): HTMLCanvasElement {
  const echelle = Math.min(3, Math.max(1, 1200 / sw))
  const c = document.createElement('canvas')
  c.width = Math.round(sw * echelle)
  c.height = Math.round(sh * echelle)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, c.width, c.height)
  const img = ctx.getImageData(0, 0, c.width, c.height)
  const d = img.data
  let min = 255
  let max = 0
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    d[i] = g
    if (g < min) min = g
    if (g > max) max = g
  }
  const etendue = Math.max(1, max - min)
  for (let i = 0; i < d.length; i += 4) {
    const g = ((d[i] - min) * 255) / etendue
    d[i] = d[i + 1] = d[i + 2] = g
  }
  ctx.putImageData(img, 0, 0)
  return c
}

export interface Lecture {
  plaques: string[]
  texte: string
}

/** Lit la zone (sx, sy, sw, sh) de l'image : plaques reconnues et texte brut. */
export async function lirePlaque(source: CanvasImageSource, sx: number, sy: number, sw: number, sh: number): Promise<Lecture> {
  const w = await chargerOcr()
  const { data } = await w.recognize(preparer(source, sx, sy, sw, sh))
  const texte = data.text.trim()
  return { plaques: extrairePlaques(texte), texte }
}

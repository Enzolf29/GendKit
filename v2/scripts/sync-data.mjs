// Copie la nomenclature NATINF officielle de la v1 vers public/data/ de la bêta
// (jamais commitée : la v1 reste la source unique).
import { copyFileSync, mkdirSync } from 'node:fs'

const src = new URL('../../public/data/natinf.json', import.meta.url)
const dir = new URL('../public/data/', import.meta.url)
mkdirSync(dir, { recursive: true })
copyFileSync(src, new URL('natinf.json', dir))
console.log('natinf.json synchronisé depuis la v1')

// Moteur de lecture de plaque (OCR) servi par l'app elle-même : aucun appel extérieur.
// Seules les versions LSTM sont copiées ; le navigateur n'en télécharge qu'une, à la première lecture.
const ocr = new URL('../public/ocr/', import.meta.url)
mkdirSync(ocr, { recursive: true })
const nm = (p) => new URL(`../node_modules/${p}`, import.meta.url)
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js']) {
  copyFileSync(nm(`tesseract.js-core/${f}`), new URL(f, ocr))
}
copyFileSync(nm('tesseract.js/dist/worker.min.js'), new URL('worker.min.js', ocr))
copyFileSync(nm('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'), new URL('eng.traineddata.gz', ocr))
console.log('moteur OCR copié dans public/ocr')

// Icônes selon la variante : bandeau « BÊTA » pour la bêta, icônes de GendKit sinon.
import { cpSync, rmSync } from 'node:fs'
const canal = process.env.VITE_CANAL === 'officiel' || process.env.VITE_CANAL === 'apk' ? process.env.VITE_CANAL : 'beta'
const sourceIcones = canal === 'beta' ? new URL('../icones-beta/', import.meta.url) : new URL('../../public/', import.meta.url)
const pub = new URL('../public/', import.meta.url)
rmSync(new URL('icons/', pub), { recursive: true, force: true })
cpSync(new URL('icons/', sourceIcones), new URL('icons/', pub), { recursive: true })
copyFileSync(new URL('favicon.png', sourceIcones), new URL('favicon.png', pub))
console.log(`icônes : variante ${canal}`)

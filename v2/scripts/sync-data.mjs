// Copie la nomenclature NATINF officielle de la v1 vers public/data/ de la bêta
// (jamais commitée : la v1 reste la source unique).
import { copyFileSync, mkdirSync } from 'node:fs'

const src = new URL('../../public/data/natinf.json', import.meta.url)
const dir = new URL('../public/data/', import.meta.url)
mkdirSync(dir, { recursive: true })
copyFileSync(src, new URL('natinf.json', dir))
console.log('natinf.json synchronisé depuis la v1')

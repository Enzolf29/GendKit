// Icônes et écran de démarrage de l'APK, générés à partir des icônes de GendKit (dossier public/ de la v1).
import sharp from 'sharp'
import { readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const FOND = '#001B47'
const p = (rel) => fileURLToPath(new URL(rel, import.meta.url))
const icone = p('../../public/icons/icon-512.png')
const masquable = p('../../public/icons/icon-512-maskable.png')
const res = p('../android/app/src/main/res/')
const DENSITES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }

async function centre(source, taille, part, sortie, rond = false) {
  const interieur = Math.round(taille * part)
  const img = await sharp(source).resize(interieur, interieur).toBuffer()
  let out = sharp({ create: { width: taille, height: taille, channels: 4, background: FOND } }).composite([{ input: img, gravity: 'center' }])
  if (rond) {
    const masque = Buffer.from(`<svg width="${taille}" height="${taille}"><circle cx="${taille / 2}" cy="${taille / 2}" r="${taille / 2}"/></svg>`)
    out = sharp(await out.png().toBuffer()).composite([{ input: masque, blend: 'dest-in' }])
  }
  await out.png().toFile(sortie)
}

for (const [d, k] of Object.entries(DENSITES)) {
  const dir = `${res}mipmap-${d}/`
  // Icône adaptative : le système découpe la forme ; le visuel tient dans la zone sûre (66 dp sur 108).
  await centre(masquable, Math.round(108 * k), 1, `${dir}ic_launcher_foreground.png`)
  await sharp(icone).resize(Math.round(48 * k), Math.round(48 * k)).png().toFile(`${dir}ic_launcher.png`)
  await centre(masquable, Math.round(48 * k), 1, `${dir}ic_launcher_round.png`, true)
}
writeFileSync(`${res}values/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${FOND}</color>\n</resources>\n`)

for (const dir of readdirSync(res).filter((n) => n.startsWith('drawable'))) {
  const f = `${res}${dir}/splash.png`
  try {
    const { width, height } = await sharp(f).metadata()
    const t = Math.round(Math.min(width, height) * 0.4)
    const img = await sharp(icone).resize(t, t).toBuffer()
    const buf = await sharp({ create: { width, height, channels: 3, background: FOND } }).composite([{ input: img, gravity: 'center' }]).png().toBuffer()
    writeFileSync(f, buf)
  } catch {
    // dossier sans écran de démarrage
  }
}
console.log('icônes Android générées')

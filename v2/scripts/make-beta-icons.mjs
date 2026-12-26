// Génère les icônes de la bêta à partir de celles de la v1 : même visuel,
// avec un bandeau orange « BÊTA » en bas pour distinguer les deux apps
// installées sur le même téléphone.
import sharp from 'sharp'
import { mkdirSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const src = new URL('../../public/', import.meta.url)
const out = new URL('../icones-beta/', import.meta.url)
mkdirSync(new URL('icons/', out), { recursive: true })

async function withBand(input, output) {
  const img = sharp(fileURLToPath(input))
  const { width, height } = await img.metadata()
  const bandH = Math.round(height * 0.26)
  const fontSize = Math.round(bandH * 0.62)
  const band = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="${height - bandH}" width="${width}" height="${bandH}" fill="#F97316"/>
      <text x="50%" y="${height - bandH / 2}" dominant-baseline="central" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="${fontSize}" fill="#FFFFFF">BÊTA</text>
    </svg>`,
  )
  await img.composite([{ input: band }]).png().toFile(output)
}

for (const name of readdirSync(new URL('icons/', src))) {
  if (!name.endsWith('.png')) continue
  await withBand(new URL(`icons/${name}`, src), fileURLToPath(new URL(`icons/${name}`, out)))
}
await withBand(new URL('favicon.png', src), fileURLToPath(new URL('favicon.png', out)))
console.log('Icônes bêta générées.')

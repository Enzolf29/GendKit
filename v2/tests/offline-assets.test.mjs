import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('Aucune ressource tierce au chargement : la police est embarquée (hors-ligne dès l\'installation)', () => {
  for (const file of ['../index.html', '../vite.config.ts', '../src/main.tsx']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8')
    assert.doesNotMatch(text, /fonts\.(googleapis|gstatic)\.com/, file)
  }
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')
  assert.match(main, /@fontsource/)
  const config = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8')
  assert.match(config, /globPatterns:[^\n]*woff2/, 'les polices doivent être précachées')
})

test('Moteur de lecture de plaque : servi par l\'app, hors précache, gardé en cache après la première lecture', () => {
  const config = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8')
  assert.match(config, /globIgnores:[^\n]*ocr\//)
  assert.match(config, /urlPattern:[^\n]*\/ocr\//)
  assert.match(config, /CacheFirst/)
  const ocr = readFileSync(new URL('../src/lib/ocr.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(ocr, /https?:\/\//, 'aucun appel extérieur')
  assert.match(ocr, /workerBlobURL:\s*false/)
})

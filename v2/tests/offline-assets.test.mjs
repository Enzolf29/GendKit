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

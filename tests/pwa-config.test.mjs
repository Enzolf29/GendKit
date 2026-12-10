import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const config = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8')

test("Le service worker v1 n'efface pas les caches de la bêta (même origine, portée englobante)", () => {
  assert.match(config, /cleanupOutdatedCaches:\s*false/)
})

test('Le service worker v1 laisse passer la bêta, avec ou sans barre finale', () => {
  const literal = config.match(/navigateFallbackDenylist:\s*\[\/(.+)\/\]/)
  assert.ok(literal, 'navigateFallbackDenylist absent')
  const re = new RegExp(literal[1])
  assert.ok(re.test('/GendKit/beta/'))
  assert.ok(re.test('/GendKit/beta'))
  assert.ok(re.test('/GendKit/beta/index.html'))
  assert.ok(!re.test('/GendKit/'))
  assert.ok(!re.test('/GendKit/betail'))
})

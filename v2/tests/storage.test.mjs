import test from 'node:test'
import assert from 'node:assert/strict'
import { STORAGE_PREFIX, DB_NAME, storageKey } from '../src/lib/storage.ts'

test('La bêta isole ses données de la v1', () => {
  assert.equal(STORAGE_PREFIX, 'gk2-')
  assert.equal(DB_NAME, 'gendkit-beta')
  assert.equal(storageKey('theme'), 'gk2-theme')
  assert.ok(!storageKey('x').startsWith('gendkit-'))
})

test('Chaque variante a son propre stockage ; la version officielle et l\'APK ne touchent ni la v1 ni la bêta', async () => {
  const { stockagePour, libellesPour } = await import('../src/lib/canal.ts')
  assert.deepEqual(stockagePour('beta'), { prefix: 'gk2-', db: 'gendkit-beta' })
  assert.deepEqual(stockagePour('officiel'), { prefix: 'gkv2-', db: 'gendkit-v2' })
  assert.deepEqual(stockagePour('apk'), { prefix: 'gkv2-', db: 'gendkit-v2' })
  assert.equal(libellesPour('beta').nom, 'GendKit bêta')
  assert.equal(libellesPour('officiel').nom, 'GendKit')
  assert.equal(libellesPour('apk').nom, 'GendKit')
})

test('Mise à jour de l\'APK : proposée seulement pour une version plus récente', async () => {
  const { plusRecente } = await import('../src/lib/canal.ts')
  assert.equal(plusRecente('2.0.1', '2.0.0'), true)
  assert.equal(plusRecente('2.1.0', '2.0.9'), true)
  assert.equal(plusRecente('2.0.0', '2.0.0'), false)
  assert.equal(plusRecente('1.9.9', '2.0.0'), false)
  assert.equal(plusRecente('2.0.0', '2.0.0-beta.5'), true)
})

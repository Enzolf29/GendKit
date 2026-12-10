import test from 'node:test'
import assert from 'node:assert/strict'
import { STORAGE_PREFIX, DB_NAME, storageKey } from '../src/lib/storage.ts'

test('La bêta isole ses données de la v1', () => {
  assert.equal(STORAGE_PREFIX, 'gk2-')
  assert.equal(DB_NAME, 'gendkit-beta')
  assert.equal(storageKey('theme'), 'gk2-theme')
  assert.ok(!storageKey('x').startsWith('gendkit-'))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme } from '../src/lib/theme.ts'

test('resolveTheme suit le téléphone en auto, sinon le choix forcé', () => {
  assert.equal(resolveTheme('auto', true), 'dark')
  assert.equal(resolveTheme('auto', false), 'light')
  assert.equal(resolveTheme('clair', true), 'light')
  assert.equal(resolveTheme('sombre', false), 'dark')
})

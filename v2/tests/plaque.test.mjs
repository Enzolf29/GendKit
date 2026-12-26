import test from 'node:test'
import assert from 'node:assert/strict'
import { extrairePlaques } from '../src/lib/plaque.ts'

test('plaque SIV lue proprement', () => {
  assert.deepEqual(extrairePlaques('AB-123-CD'), ['AB-123-CD'])
  assert.deepEqual(extrairePlaques(' F  AB 123 CD 29 '), ['AB-123-CD'])
})

test('confusions courantes corrigées selon la position', () => {
  assert.deepEqual(extrairePlaques('AB-I2S-CD'), ['AB-125-CD'])
  assert.deepEqual(extrairePlaques('A8-123-C0'), ['AB-123-CD'])
  assert.deepEqual(extrairePlaques('GH-4O7-KL'), ['GH-407-KL'])
})

test('lettres interdites en SIV (I, O, U) écartées', () => {
  assert.deepEqual(extrairePlaques('IO-123-UU'), [])
})

test('ancien format FNI reconnu', () => {
  assert.deepEqual(extrairePlaques('1234 AB 29'), ['1234-AB-29'])
  assert.deepEqual(extrairePlaques('567 ABC 2A'), ['567-ABC-2A'])
})

test('bruit sans plaque : rien', () => {
  assert.deepEqual(extrairePlaques('RENAULT CLIO'), [])
  assert.deepEqual(extrairePlaques(''), [])
})

test('plusieurs candidats sans doublon', () => {
  assert.deepEqual(extrairePlaques('AB-123-CD\nAB 123 CD\nEF-456-GH'), ['AB-123-CD', 'EF-456-GH'])
})

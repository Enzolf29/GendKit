import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluerAlcool, SEUILS_RENFORCES, CAS_PARTICULIERS } from '../src/lib/alcool.ts'
import { evaluerVitesse, NATINF_VITESSE } from '../src/lib/vitesse.ts'
import { ficheDepuisCalcul } from '../src/lib/pve.ts'

const natinf = JSON.parse(readFileSync(new URL('../../public/data/natinf.json', import.meta.url), 'utf8')).infractions
const existe = (n) => natinf.some((e) => e.numero.trim() === n)

test('alcool : marge et palier', () => {
  const a = evaluerAlcool(0.35)
  assert.equal(a.marge, 0.032)
  assert.equal(a.retenue, 0.318)
  assert.equal(a.natinf, '13322')
  assert.equal(evaluerAlcool(0.45).retenue, 0.414)
  assert.equal(evaluerAlcool(0.45).natinf, '1247')
  assert.equal(evaluerAlcool(0.26).retenue, 0.228)
  assert.equal(evaluerAlcool(0.26).natinf, null)
  assert.equal(evaluerAlcool(2.5).retenue, 1.75)
  assert.equal(evaluerAlcool(2.5).natinf, '1247')
  assert.equal(evaluerAlcool(0.02).retenue, 0)
})

test('vitesse : marge, excès et palier', () => {
  let v = evaluerVitesse(78, 50, 'fixe', false)
  assert.deepEqual([v.marge, v.retenue, v.exces, v.natinf], [5, 73, 23, '11302'])
  v = evaluerVitesse(56, 50, 'fixe', false)
  assert.deepEqual([v.retenue, v.exces, v.natinf], [51, 1, '35273'])
  assert.equal(evaluerVitesse(55, 50, 'fixe', false).natinf, null)
  v = evaluerVitesse(140, 90, 'mobile', false)
  assert.deepEqual([v.marge, v.retenue, v.exces, v.natinf], [14, 126, 36, '11301'])
  v = evaluerVitesse(160, 90, 'fixe', true)
  assert.deepEqual([v.retenue, v.natinf], [152, '22037'])
  assert.equal(evaluerVitesse(160, 90, 'fixe', false).natinf, '21526')
  assert.equal(evaluerVitesse(100, 90, 'fixe', true).natinf, '25387')
})

test('vitesse : marge arrondie au km/h supérieur, vitesse retenue entière', () => {
  let v = evaluerVitesse(128, 80, 'fixe', false)
  assert.deepEqual([v.marge, v.retenue, v.exces, v.natinf], [7, 121, 41, '21527'])
  v = evaluerVitesse(105, 90, 'fixe', false)
  assert.deepEqual([v.marge, v.retenue, v.exces], [6, 99, 9])
  v = evaluerVitesse(78.5, 50, 'fixe', false)
  assert.deepEqual([v.retenue, v.exces], [73, 23])
})

test('calculs : tous les NATINF existent dans la nomenclature en vigueur', () => {
  const tous = [...NATINF_VITESSE, '13322', '1247', ...SEUILS_RENFORCES.map((s) => s.natinf), ...CAS_PARTICULIERS.map((c) => c.natinf)]
  for (const n of tous) assert.ok(existe(n), n)
})

test('ficheDepuisCalcul : infraction et observation déjà remplies', () => {
  const f = ficheDepuisCalcul(new Date('2026-12-26T10:00:00Z'), null, { numero: '13322', qualification: 'CONDUITE…' }, 'Alcoolémie mesurée 0,350 mg/L')
  assert.deepEqual(f.natinfs, [{ numero: '13322', qualification: 'CONDUITE…' }])
  assert.equal(f.observations, 'Alcoolémie mesurée 0,350 mg/L')
  assert.equal(f.statut, 'en-cours')
})

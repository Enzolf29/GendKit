import test from 'node:test'
import assert from 'node:assert/strict'
import { normalize, natureShort, loadNatinf } from '../src/lib/natinfData.ts'
import { getPoints, getAmendeClasse, getObservation } from '../src/lib/legal.ts'

test('normalize', () => {
  assert.equal(normalize("Défaut d'assurance"), 'defaut d assurance')
  assert.equal(normalize('  Téléphone–tenu  '), 'telephone tenu')
})
test('natureShort', () => {
  assert.equal(natureShort('Contravention de classe 1'), '1re classe')
  assert.equal(natureShort('Contravention de classe 4'), '4e classe')
  assert.equal(natureShort('Délit'), 'Délit')
})
test('loadNatinf lit la nomenclature', async () => {
  const fake = async () => new Response(JSON.stringify({ infractions: [{ numero: '23800', nature: 'Contravention de classe 4', qualification: 'X', definiePar: '', reprimeePar: '' }] }))
  assert.equal((await loadNatinf(fake, 'x'))[0].numero, '23800')
})
test('loadNatinf échec → erreur claire', async () => {
  await assert.rejects(loadNatinf(async () => { throw new TypeError('offline') }, 'x'), /Nomenclature indisponible/)
  await assert.rejects(loadNatinf(async () => new Response('', { status: 404 }), 'x'), /Nomenclature indisponible/)
})
test('Points et amendes repris de la v1', () => {
  const e = { numero: '23800', nature: 'Contravention de classe 4', qualification: "USAGE D'UN TELEPHONE TENU EN MAIN PAR LE CONDUCTEUR D'UN VEHICULE EN CIRCULATION", definiePar: '', reprimeePar: '' }
  assert.equal(getPoints(e)?.points, 3)
  assert.deepEqual(getAmendeClasse('Contravention de classe 4'), { minoree: 90, forfaitaire: 135, majoree: 375 })
  assert.match(getAmendeClasse('Contravention de classe 5').note, /Pas d'amende forfaitaire/)
  assert.equal(getPoints({ ...e, numero: '99999', qualification: "REDEVABLE DE L'AMENDE X", definiePar: 'ART.L.121-3 C.ROUTE' })?.points, 0)
  assert.equal(typeof getObservation('00000'), 'undefined')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { badgesFor } from '../src/lib/badges.ts'
import { sanctionsFor } from '../src/lib/detail.ts'

const tel = { numero: '23800', nature: 'Contravention de classe 4', qualification: "USAGE D'UN TELEPHONE TENU EN MAIN PAR LE CONDUCTEUR D'UN VEHICULE EN CIRCULATION", definiePar: '', reprimeePar: '' }
const base = { natinf: '23800', titre: 'Téléphone', theme: 'telephone-equipements', rang: 1, motsCles: [], amende: null, retention: null, suspension: null, immobilisation: null }
const af = { type: 'AF', minoree: 90, forfaitaire: 135, majoree: 375, source: 'x' }

test('repères : points, amende, rétention, immobilisation dans cet ordre', () => {
  const c = { ...base, amende: af, retention: { possible: true, source: 'x' }, immobilisation: { possible: true, provisoire: true, fourriere: false, source: 'x' } }
  assert.deepEqual(badgesFor(tel, c).map((b) => [b.kind, b.valeur, b.libelle]), [
    ['points', '−3', 'points'],
    ['amende', '135 €', 'forfaitaire'],
    ['retention', 'Possible', 'rétention'],
    ['immobilisation', 'Possible', 'immobilisation provisoire'],
  ])
})
test('repères : AFD, et rien pour une donnée absente ou « non »', () => {
  const c = { ...base, amende: { type: 'AFD', minoree: 640, forfaitaire: 800, majoree: 1600, source: 'x' }, retention: { possible: false, source: 'x' } }
  const b = badgesFor({ ...tel, numero: '7536' }, c)
  assert.deepEqual(b.map((x) => [x.valeur, x.libelle]), [['800 €', 'AFD']])
  assert.deepEqual(badgesFor({ ...tel, numero: '99999' }), [])
})
test('fiche : amende AF, points, et lignes absentes', () => {
  const l = sanctionsFor(tel, { ...base, amende: af })
  assert.equal(l[0].titre, 'Amende')
  assert.equal(l[0].texte, 'Minorée 90 € · Forfaitaire 135 € · Majorée 375 €')
  assert.equal(l[1].titre, 'Retrait de points')
  assert.equal(l[1].texte, '3 points')
  assert.equal(l.length, 2)
})
test('fiche : barème de classe hors courantes, avec avertissement', () => {
  const l = sanctionsFor({ ...tel, numero: '99999' })
  assert.match(l[0].texte, /Forfaitaire 135 €/)
  assert.match(l[0].texte, /n'a pas été vérifiée/)
  const c5 = sanctionsFor({ ...tel, numero: '99998', nature: 'Contravention de classe 5' })
  assert.match(c5[0].texte, /Pas d'amende forfaitaire/)
})
test('fiche : mesures avec précision, y compris quand ce n\'est pas possible', () => {
  const c = { ...base, retention: { possible: false, precision: 'Possible si autre infraction.', source: 'x' },
    immobilisation: { possible: true, provisoire: true, fourriere: true, source: 'x' }, suspension: { texte: '3 ans au plus', source: 'x' } }
  const l = sanctionsFor(tel, c)
  const r = l.find((x) => x.titre === 'Rétention du permis')
  assert.equal(r.texte, 'Non. Possible si autre infraction.')
  assert.equal(l.some((x) => x.titre === 'Suspension'), false, 'la suspension relève du préfet ou du juge : pas affichée')
  assert.equal(l.find((x) => x.titre === 'Immobilisation').texte, 'Possible, dont immobilisation provisoire. Mise en fourrière possible.')
})

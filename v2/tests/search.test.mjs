import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { COURANTES, SYNONYMES } from '../src/lib/courantes.ts'
import { buildIndex, search, listCourantes } from '../src/lib/search.ts'

const natinf = JSON.parse(readFileSync(new URL('../../public/data/natinf.json', import.meta.url), 'utf8')).infractions
const index = buildIndex(natinf, COURANTES, SYNONYMES)

const top = (q, n = 1) => search(index, q).slice(0, n).map((r) => r.entry.numero)
test('langage du terrain', () => {
  assert.equal(top('portable')[0], '23800')
  assert.equal(top('telephone au volant')[0], '23800')
  assert.equal(top('feu grillé')[0], '210')
  assert.equal(top('stop')[0], '203')
  assert.ok(top('sans assurance', 3).includes('6163'))
  assert.ok(top('ct', 3).includes('12522'))
})
test('numéro NATINF', () => {
  assert.equal(top('23800')[0], '23800')
  assert.ok(search(index, '238').every((r) => r.entry.numero.startsWith('238')))
})
test('search tolère les fautes', () => {
  assert.ok(top('telephonne', 3).includes('23800'))
  assert.ok(top('feux rouges', 3).includes('210'))
})
test('requêtes dégénérées', () => {
  for (const q of ['', ' ', 'a', 'de', '-', "l'"]) assert.doesNotThrow(() => search(index, q))
  assert.deepEqual(search(index, ''), [])
})
test('requête large', () => {
  const r = search(index, 'vehicule')
  assert.ok(r.length <= 50)
  assert.ok(r[0].courante, 'une courante en tête')
})
test('Chaque courante se retrouve par son titre et ses mots-clés', () => {
  for (const c of COURANTES) {
    assert.ok(top(c.titre, 3).includes(c.natinf), c.titre)
    for (const m of c.motsCles) assert.ok(top(m, 10).includes(c.natinf), `${c.natinf} « ${m} »`)
  }
})

// Compléments : règles fixées non couvertes ci-dessus
test('numéro : exact, puis courantes, puis ordre numérique', () => {
  const r = search(index, '23', 1000)
  assert.equal(r[0].entry.numero, '23', 'numéro exact en tête')
  assert.equal(r[1].entry.numero, '23800', 'puis les courantes')
  assert.ok(r[1].courante)
  const rest = r.slice(2).map((x) => Number(x.entry.numero))
  assert.ok(rest.length > 10 && !rest.includes(23800))
  assert.deepEqual(rest, [...rest].sort((a, b) => a - b))
  assert.ok(r.every((x) => x.entry.numero.startsWith('23')))
  assert.equal(search(index, '2').length, 50, 'limite par défaut')
  assert.equal(search(index, '2', 7).length, 7)
})
test('mots vides seuls : aucun résultat', () => {
  assert.deepEqual(search(index, 'de la'), [])
  assert.deepEqual(search(index, "l'"), [])
})
test('feux rouges : les intitulés officiels « FEUX ROUGES » remontent aussi', () => {
  const r = top('feux rouges', 50)
  assert.equal(r[0], '210')
  assert.ok(r.includes('22892'))
})
test('listCourantes : triées par rang, filtre par thème', () => {
  const all = listCourantes(index)
  assert.equal(all.length, COURANTES.length)
  assert.deepEqual(all.map((r) => r.courante.rang), [...COURANTES.map((c) => c.rang)].sort((a, b) => a - b))
  const sig = listCourantes(index, 'signalisation')
  assert.ok(sig.length >= 2 && sig.every((r) => r.courante.theme === 'signalisation'))
  assert.equal(sig[0].entry.numero, '210')
})

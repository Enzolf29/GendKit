import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { COURANTES, THEMES, SOURCES, SYNONYMES, getCourante, validateCourantes, validateSynonymes } from '../src/lib/courantes.ts'
import raw from '../src/data/courantes.json' with { type: 'json' }
import synRaw from '../src/data/synonymes.json' with { type: 'json' }

const natinf = JSON.parse(readFileSync(new URL('../../public/data/natinf.json', import.meta.url), 'utf8')).infractions

const base = (over = {}) => ({
  natinf: '23800', titre: 'Téléphone tenu en main', theme: 'telephone-equipements', rang: 1, motsCles: ['telephone'],
  amende: null, retention: null, suspension: null, immobilisation: null, ...over,
})
const SRC = { s: { label: 'x', url: 'https://www.legifrance.gouv.fr/x' } }
const data = (entries, sources = SRC) => ({ sources, entries })
const errs = (entries, sources) => validateCourantes(data(entries, sources), natinf)
const af4 = { type: 'AF', minoree: 90, forfaitaire: 135, majoree: 375, source: 's' }

test('fichiers réels : aucune erreur', () => {
  assert.deepEqual(validateCourantes(raw, natinf), [])
  assert.deepEqual(validateSynonymes(synRaw), [])
  assert.ok(COURANTES.length >= 5)
  assert.ok(THEMES.length === 9)
  assert.deepEqual(SOURCES, raw.sources)
  assert.equal(getCourante('23800')?.theme, 'telephone-equipements')
  assert.equal(getCourante('0'), undefined)
  assert.ok(SYNONYMES.portable.includes('telephone'))
})
test('contrôle : une entrée valide passe', () => {
  assert.deepEqual(errs([base({ amende: af4 })]), [])
})
test('natinf inconnu de l\'édition', () => {
  assert.match(errs([base({ natinf: '99999999' })]).join(), /inconnu/)
})
test('natinf en double', () => {
  assert.match(errs([base(), base({ rang: 2 })]).join(), /double/)
})
test('rang : entier >= 1 et unique', () => {
  assert.match(errs([base({ rang: 0 })]).join(), /rang/)
  assert.match(errs([base({ rang: 1.5 })]).join(), /rang/)
  assert.match(errs([base(), base({ natinf: '210', rang: 1 })]).join(), /rang.*double|double.*rang/i)
})
test('theme dans THEMES', () => {
  assert.match(errs([base({ theme: 'autre' })]).join(), /theme/)
})
test('titre non vide et <= 60 caractères', () => {
  assert.match(errs([base({ titre: '' })]).join(), /titre/)
  assert.match(errs([base({ titre: 'x'.repeat(61) })]).join(), /titre/)
})
test('mots-clés normalisés', () => {
  assert.match(errs([base({ motsCles: ['Téléphone'] })]).join(), /motsCles/)
})
test('source obligatoire, connue et Légifrance', () => {
  assert.match(errs([base({ suspension: { texte: 't', source: 'inconnue' } })]).join(), /source/)
  assert.match(errs([base({ suspension: { texte: 't', source: '' } })]).join(), /source/)
  const bad = { s: { label: 'x', url: 'https://example.com/' } }
  assert.match(errs([base({ suspension: { texte: 't', source: 's' } })], bad).join(), /legifrance/i)
  assert.deepEqual(errs([base({ suspension: { texte: 't', source: 's' } })]), [])
})
test('AF : classes 1 à 4 seulement, montants de la classe', () => {
  assert.match(errs([base({ natinf: '6163', amende: af4 })]).join(), /AF/) // délit
  assert.match(errs([base({ amende: { ...af4, forfaitaire: 100 } })]).join(), /forfaitaire/)
  assert.match(errs([base({ amende: { ...af4, majoree: 1 } })]).join(), /majoree/)
  assert.match(errs([base({ amende: { ...af4, minoree: 5 } })]).join(), /minoree/)
  assert.deepEqual(errs([base({ amende: { ...af4, minoree: null } })]), []) // stationnement : pas de minorée
})
test('AFD : délit seulement, minoree < forfaitaire < majoree', () => {
  const afd = { type: 'AFD', minoree: 400, forfaitaire: 800, majoree: 1600, source: 's' }
  assert.deepEqual(errs([base({ natinf: '6163', amende: afd })]), [])
  assert.match(errs([base({ amende: afd })]).join(), /AFD/) // contravention
  assert.match(errs([base({ natinf: '6163', amende: { ...afd, minoree: 800 } })]).join(), /minoree/)
  assert.match(errs([base({ natinf: '6163', amende: { ...afd, majoree: 800 } })]).join(), /majoree/)
})
test('contravention de 5e classe : amende null, aucune ou AF à montants explicites', () => {
  const c5 = natinf.find((e) => e.nature === 'Contravention de classe 5').numero.trim()
  assert.deepEqual(errs([base({ natinf: c5 })]), [])
  assert.deepEqual(errs([base({ natinf: c5, amende: { type: 'aucune', precision: 'p', source: 's' } })]), [])
  // CPP R48-1 II : certaines contraventions de 5e classe sont éligibles à l'amende forfaitaire
  const af5 = { type: 'AF', minoree: null, forfaitaire: 200, majoree: 450, source: 's' }
  assert.deepEqual(errs([base({ natinf: c5, amende: af5 })]), [])
  assert.deepEqual(errs([base({ natinf: c5, amende: { ...af5, minoree: 150 } })]), [])
  assert.match(errs([base({ natinf: c5, amende: { ...af5, forfaitaire: 450 } })]).join(), /classe 5|majoree/)
  assert.match(errs([base({ natinf: c5, amende: { ...af5, minoree: 200 } })]).join(), /classe 5|minoree/)
})
test('immobilisation : provisoire ou fourrière => possible', () => {
  const imm = (o) => ({ possible: true, provisoire: false, fourriere: false, source: 's', ...o })
  assert.deepEqual(errs([base({ immobilisation: imm({ provisoire: true }) })]), [])
  assert.match(errs([base({ immobilisation: imm({ possible: false, provisoire: true }) })]).join(), /immobilisation/)
  assert.match(errs([base({ immobilisation: imm({ possible: false, fourriere: true }) })]).join(), /immobilisation/)
})
test('synonymes : clés et valeurs normalisées, aucune valeur vide', () => {
  assert.deepEqual(validateSynonymes({ portable: ['telephone'] }), [])
  assert.match(validateSynonymes({ Portable: ['telephone'] }).join(), /clé/)
  assert.match(validateSynonymes({ portable: ['Téléphone'] }).join(), /valeur/)
  assert.match(validateSynonymes({ portable: [] }).join(), /vide/)
  assert.match(validateSynonymes({ portable: [''] }).join(), /vide/)
})
test('synonymes requis par le cahier des charges', () => {
  const need = { portable: 'telephone', smartphone: 'telephone', gsm: 'telephone', stup: 'stupefiant', cannabis: 'stupefiant', shit: 'stupefiant',
    beuh: 'stupefiant', drogue: 'stupefiant', bourre: 'alcool', alcoolemie: 'alcool', alcolemie: 'alcool', 'feu grille': 'feu rouge',
    'feu rouge grille': 'feu rouge', ct: 'controle technique', plaque: 'immatriculation', trottinette: 'engin de deplacement personnel motorise',
    'trottinette electrique': 'engin de deplacement personnel motorise', 'sans permis': 'sans permis de conduire', volant: 'conduisant' }
  for (const [k, v] of Object.entries(need)) assert.ok(SYNONYMES[k]?.includes(v), k)
  assert.deepEqual(SYNONYMES.volant, ['conduisant', 'conducteur', 'conduite'])
})
test('type d\'amende inconnu rejeté', () => {
  const c5 = natinf.find((e) => e.nature === 'Contravention de classe 5').numero.trim()
  assert.match(errs([base({ natinf: c5, amende: { ...af4, type: 'af' } })]).join(), /type/)
  assert.match(errs([base({ amende: { ...af4, type: 'AFF' } })]).join(), /type/)
})
test('montants : entiers obligatoires', () => {
  const afd = { type: 'AFD', minoree: 400, forfaitaire: 800, majoree: 1600, source: 's' }
  assert.match(errs([base({ natinf: '6163', amende: { ...afd, minoree: '400', forfaitaire: '800' } })]).join(), /montant/)
  assert.match(errs([base({ natinf: '6163', amende: { ...afd, majoree: 1600.5 } })]).join(), /montant/)
  assert.match(errs([base({ natinf: '6163', amende: { ...afd, minoree: null } })]).join(), /montant/)
  assert.match(errs([base({ amende: { ...af4, forfaitaire: '135' } })]).join(), /montant/)
  assert.match(errs([base({ amende: { ...af4, minoree: 'x' } })]).join(), /montant/)
})
test('motsCles absent ou non tableau : erreur sans exception', () => {
  const e1 = base(); delete e1.motsCles
  assert.match(errs([e1, base({ natinf: '210', rang: 2, titre: '' })]).join(), /motsCles/)
  assert.match(errs([e1, base({ natinf: '210', rang: 2, titre: '' })]).join(), /titre/)
  assert.match(errs([base({ motsCles: 'telephone' })]).join(), /motsCles/)
})

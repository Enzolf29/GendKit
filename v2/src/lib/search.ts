import { normalize } from './natinfData.ts'
import type { Courante, ThemeId } from './courantes.ts'
import type { NatinfEntry } from './types.ts'

export interface SearchResult {
  entry: NatinfEntry
  courante?: Courante
}

/** Rang de champ : 0 = titre courant, 1 = mots-clés, 2 = intitulé officiel. */
type Tier = 0 | 1 | 2

interface Doc {
  entry: NatinfEntry
  numero: string
  courante?: Courante
}

export interface SearchIndex {
  docs: Doc[]
  /** Documents triés par numéro (ordre numérique), pour les requêtes numériques. */
  byNumero: Doc[]
  /** Vocabulaire (mots normalisés et sans pluriel), trié. */
  vocab: string[]
  /** postings[i] : documents contenant vocab[i], encodés doc * 4 + rang de champ (le meilleur). */
  postings: number[][]
  /** Synonymes : clé découpée en mots (sans pluriel) → alternatives découpées en mots. */
  synonymes: Map<string, string[][]>
  maxSynWords: number
}

const STOP = new Set('de du des la le les l d un une en a au aux et par pour sur dans avec'.split(' '))
const DEFAULT_LIMIT = 50
const FUZZY_MIN = 5

/** Pluriel : un s ou x final est ignoré pour les mots de 4 lettres ou plus. */
function stem(w: string): string {
  return w.length >= 4 && (w.endsWith('s') || w.endsWith('x')) ? w.slice(0, -1) : w
}

/** Texte → mots normalisés (sans ponctuation), sans pluriel. Les mots vides sont conservés. */
function words(s: string): string[] {
  return normalize(s).split(/[^a-z0-9]+/).filter(Boolean).map(stem)
}

const contentWords = (s: string): string[] => words(s).filter((w) => !STOP.has(w))

export function buildIndex(entries: NatinfEntry[], courantes: Courante[], synonymes: Record<string, string[]>): SearchIndex {
  const courByNumero = new Map(courantes.map((c) => [c.natinf.trim(), c]))
  const docs: Doc[] = entries.map((entry) => {
    const numero = entry.numero.trim()
    const courante = courByNumero.get(numero)
    return courante ? { entry, numero, courante } : { entry, numero }
  })

  // mot → (doc → meilleur rang de champ)
  const wordDocs = new Map<string, Map<number, Tier>>()
  const add = (text: string, doc: number, tier: Tier) => {
    for (const w of contentWords(text)) {
      let m = wordDocs.get(w)
      if (!m) wordDocs.set(w, (m = new Map()))
      const prev = m.get(doc)
      if (prev === undefined || tier < prev) m.set(doc, tier)
    }
  }
  docs.forEach((d, i) => {
    if (d.courante) {
      add(d.courante.titre, i, 0)
      for (const m of d.courante.motsCles) add(m, i, 1)
    }
    add(d.entry.qualification, i, 2)
  })
  const vocab = [...wordDocs.keys()].sort()
  const postings = vocab.map((w) => [...wordDocs.get(w)!].map(([doc, tier]) => doc * 4 + tier))

  const syn = new Map<string, string[][]>()
  let maxSynWords = 0
  for (const [k, values] of Object.entries(synonymes)) {
    const kw = words(k)
    if (kw.length === 0) continue
    maxSynWords = Math.max(maxSynWords, kw.length)
    const alts = values.map(contentWords).filter((a) => a.length > 0)
    syn.set(kw.join(' '), alts)
  }

  const byNumero = [...docs].sort((a, b) => Number(a.numero) - Number(b.numero) || a.numero.localeCompare(b.numero))
  return { docs, byNumero, vocab, postings, synonymes: syn, maxSynWords }
}

const toResult = (d: Doc): SearchResult => (d.courante ? { entry: d.entry, courante: d.courante } : { entry: d.entry })

export function listCourantes(index: SearchIndex, theme?: ThemeId): SearchResult[] {
  return index.docs
    .filter((d) => d.courante && (!theme || d.courante.theme === theme))
    .sort((a, b) => a.courante!.rang - b.courante!.rang)
    .map(toResult)
}

export function search(index: SearchIndex, query: string, limit = DEFAULT_LIMIT): SearchResult[] {
  const q = query.trim()
  if (/^\d+$/.test(q)) return searchNumero(index, q, limit)
  const expressions = parseQuery(index, q)
  if (expressions.length === 0) return []
  let ranked = rank(index, expressions, false)
  if (ranked.length === 0) ranked = rank(index, expressions, true)
  return ranked.slice(0, limit).map((i) => toResult(index.docs[i]))
}

function searchNumero(index: SearchIndex, q: string, limit: number): SearchResult[] {
  const matches = index.byNumero.filter((d) => d.numero.startsWith(q))
  const key = (d: Doc) => (d.numero === q ? 0 : d.courante ? 1 : 2)
  // tri stable : l'ordre numérique est conservé à l'intérieur de chaque groupe ; courantes par rang
  matches.sort((a, b) => key(a) - key(b) || (key(a) === 1 ? a.courante!.rang - b.courante!.rang : 0))
  return matches.slice(0, limit).map(toResult)
}

/**
 * Requête → liste d'expressions ; chaque expression est une liste d'alternatives,
 * chaque alternative une liste de mots qui doivent tous correspondre.
 */
function parseQuery(index: SearchIndex, q: string): string[][][] {
  const tokens = words(q)
  const expressions: string[][][] = []
  let i = 0
  while (i < tokens.length) {
    let matched = false
    for (let n = Math.min(index.maxSynWords, tokens.length - i); n >= 1; n--) {
      const key = tokens.slice(i, i + n).join(' ')
      const alts = index.synonymes.get(key)
      if (!alts) continue
      const own = tokens.slice(i, i + n).filter((w) => !STOP.has(w))
      expressions.push(own.length > 0 ? [own, ...alts] : alts)
      i += n
      matched = true
      break
    }
    if (matched) continue
    if (!STOP.has(tokens[i])) expressions.push([[tokens[i]]])
    i++
  }
  return expressions.filter((e) => e.length > 0)
}

/** Index des mots du vocabulaire commençant par `prefix` (recherche dichotomique). */
function prefixRange(vocab: string[], prefix: string): [number, number] {
  const lower = (target: string) => {
    let lo = 0
    let hi = vocab.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (vocab[mid] < target) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  return [lower(prefix), lower(prefix + '￿')]
}

/** Distance (OSA, inversion comprise) entre `q` et un début de `w`, bornée à 1 : vrai si ≤ 1. */
function fuzzyPrefix(q: string, w: string): boolean {
  const n = q.length
  const m = Math.min(w.length, n + 1)
  if (m < n - 1) return false
  let prev2: number[] = []
  let prev: number[] = Array.from({ length: m + 1 }, (_, j) => j)
  for (let i = 1; i <= n; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= m; j++) {
      const cost = q[i - 1] === w[j - 1] ? 0 : 1
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && q[i - 1] === w[j - 2] && q[i - 2] === w[j - 1]) v = Math.min(v, prev2[j - 2] + 1)
      cur.push(v)
      if (v < rowMin) rowMin = v
    }
    if (rowMin > 1) return false
    prev2 = prev
    prev = cur
  }
  for (let j = Math.max(0, n - 1); j <= m; j++) if (prev[j] <= 1) return true
  return false
}

/** Documents où le mot correspond (début de mot, ou à une erreur près), avec le meilleur rang de champ. */
function matchWord(index: SearchIndex, w: string, fuzzy: boolean, cache: Map<string, Map<number, Tier>>): Map<number, Tier> {
  const cacheKey = (fuzzy ? '~' : '') + w
  const hit = cache.get(cacheKey)
  if (hit) return hit
  const out = new Map<number, Tier>()
  const collect = (vi: number) => {
    for (const p of index.postings[vi]) {
      const doc = p >> 2
      const tier = (p & 3) as Tier
      const prev = out.get(doc)
      if (prev === undefined || tier < prev) out.set(doc, tier)
    }
  }
  if (fuzzy && w.length >= FUZZY_MIN) {
    for (let vi = 0; vi < index.vocab.length; vi++) if (fuzzyPrefix(w, index.vocab[vi])) collect(vi)
  } else {
    const [from, to] = prefixRange(index.vocab, w)
    for (let vi = from; vi < to; vi++) collect(vi)
  }
  cache.set(cacheKey, out)
  return out
}

/** Documents satisfaisant toutes les expressions, triés selon les règles de classement. */
function rank(index: SearchIndex, expressions: string[][][], fuzzy: boolean): number[] {
  const cache = new Map<string, Map<number, Tier>>()
  let result: Map<number, Tier> | null = null // doc → rang de champ de la requête (max des expressions)
  for (const alts of expressions) {
    // expression : doc → meilleur rang parmi les alternatives (min)
    const expr = new Map<number, Tier>()
    for (const alt of alts) {
      // alternative : tous ses mots doivent correspondre ; rang = max des rangs des mots
      let altDocs: Map<number, Tier> | null = null
      for (const w of alt) {
        const wd = matchWord(index, w, fuzzy, cache)
        if (altDocs === null) altDocs = new Map(wd)
        else {
          const next = new Map<number, Tier>()
          for (const [doc, t] of altDocs) {
            const t2 = wd.get(doc)
            if (t2 !== undefined) next.set(doc, t > t2 ? t : t2)
          }
          altDocs = next
        }
        if (altDocs.size === 0) break
      }
      if (!altDocs) continue
      for (const [doc, t] of altDocs) {
        const prev = expr.get(doc)
        if (prev === undefined || t < prev) expr.set(doc, t)
      }
    }
    if (result === null) result = expr
    else {
      const next = new Map<number, Tier>()
      for (const [doc, t] of result) {
        const t2 = expr.get(doc)
        if (t2 !== undefined) next.set(doc, t > t2 ? t : t2)
      }
      result = next
    }
    if (result.size === 0) return []
  }
  if (!result) return []
  const docs = index.docs
  const tiers = result
  return [...tiers.keys()].sort((a, b) => {
    const da = docs[a]
    const db = docs[b]
    return (
      (da.courante ? 0 : 1) - (db.courante ? 0 : 1) ||
      tiers.get(a)! - tiers.get(b)! ||
      (da.courante?.rang ?? 0) - (db.courante?.rang ?? 0) ||
      da.entry.qualification.length - db.entry.qualification.length ||
      Number(da.numero) - Number(db.numero)
    )
  })
}

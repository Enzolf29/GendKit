import courantesData from '../data/courantes.json' with { type: 'json' }
import synonymesData from '../data/synonymes.json' with { type: 'json' }
import { normalize } from './natinfData.ts'
import { getAmendeClasse } from './legal.ts'
import type { NatinfEntry, Source } from './types.ts'

export type ThemeId =
  | 'vitesse' | 'alcool-stup' | 'telephone-equipements' | 'signalisation' | 'papiers'
  | 'stationnement' | 'deux-roues-edpm' | 'comportements' | 'ordre-public'

export type Amende =
  | { type: 'AF'; minoree: number | null; forfaitaire: number; majoree: number; source: string }
  | { type: 'AFD'; minoree: number; forfaitaire: number; majoree: number; exclusions?: string; source: string }
  | { type: 'aucune'; precision: string; source: string }
export type Mesure = { possible: boolean; precision?: string; source: string }
export type Suspension = { texte: string; source: string }
export type Immobilisation = { possible: boolean; provisoire: boolean; fourriere: boolean; precision?: string; source: string }

export interface Courante {
  natinf: string
  titre: string
  theme: ThemeId
  rang: number
  motsCles: string[]
  amende: Amende | null
  retention: Mesure | null
  suspension: Suspension | null
  immobilisation: Immobilisation | null
  note?: string
}

export const THEMES: { id: ThemeId; label: string }[] = [
  { id: 'vitesse', label: 'Vitesse' },
  { id: 'alcool-stup', label: 'Alcool et stupéfiants' },
  { id: 'telephone-equipements', label: 'Téléphone, ceinture, équipements' },
  { id: 'signalisation', label: 'Feux, stop, priorités' },
  { id: 'papiers', label: 'Permis, assurance, papiers' },
  { id: 'stationnement', label: 'Stationnement' },
  { id: 'deux-roues-edpm', label: 'Deux-roues et trottinettes' },
  { id: 'comportements', label: 'Comportements dangereux' },
  { id: 'ordre-public', label: 'Ordre public' },
]

export interface CourantesFile {
  sources: Record<string, Source>
  entries: Courante[]
}

const file = courantesData as unknown as CourantesFile & { edition: string; updatedAt: string }

export const COURANTES: Courante[] = file.entries
export const SOURCES: Record<string, Source> = file.sources
export const SYNONYMES: Record<string, string[]> = synonymesData

const byNumero = new Map(COURANTES.map((c) => [c.natinf, c]))
export function getCourante(numero: string): Courante | undefined {
  return byNumero.get(numero.trim())
}

const LEGIFRANCE = 'https://www.legifrance.gouv.fr/'

/** Garde-fous du jeu de données : retourne la liste des erreurs (vide si tout est conforme). */
export function validateCourantes(data: CourantesFile, natinf: NatinfEntry[]): string[] {
  const errors: string[] = []
  const nature = new Map(natinf.map((n) => [n.numero.trim(), n.nature]))
  const themes = new Set<string>(THEMES.map((t) => t.id))
  const sources = data.sources ?? {}

  for (const [id, s] of Object.entries(sources)) {
    if (!s?.url?.startsWith(LEGIFRANCE)) errors.push(`source ${id} : l'URL doit commencer par ${LEGIFRANCE} (legifrance)`)
  }

  const seenNatinf = new Set<string>()
  const seenRang = new Set<number>()
  for (const c of data.entries) {
    const at = `${c.natinf} :`
    const nat = nature.get(c.natinf)
    if (nat === undefined) errors.push(`${at} natinf inconnu de l'édition`)
    if (seenNatinf.has(c.natinf)) errors.push(`${at} natinf en double`)
    seenNatinf.add(c.natinf)
    if (!Number.isInteger(c.rang) || c.rang < 1) errors.push(`${at} rang invalide (entier >= 1 attendu)`)
    else if (seenRang.has(c.rang)) errors.push(`${at} rang ${c.rang} en double`)
    seenRang.add(c.rang)
    if (!themes.has(c.theme)) errors.push(`${at} theme inconnu "${c.theme}"`)
    if (typeof c.titre !== 'string' || c.titre.trim() === '' || c.titre.length > 60) errors.push(`${at} titre vide ou de plus de 60 caractères`)
    if (!Array.isArray(c.motsCles)) errors.push(`${at} motsCles absent ou n'est pas un tableau`)
    else for (const m of c.motsCles) if (typeof m !== 'string' || normalize(m) !== m || m === '') errors.push(`${at} motsCles non normalisé "${m}"`)

    const fields: [string, { source: string } | null][] = [
      ['amende', c.amende], ['retention', c.retention], ['suspension', c.suspension], ['immobilisation', c.immobilisation],
    ]
    for (const [name, f] of fields) {
      if (f && !(f.source && sources[f.source])) errors.push(`${at} ${name} : source absente ou inconnue "${f?.source}"`)
    }

    const a = c.amende
    if (a) {
      const amounts: [string, unknown, boolean][] = [['forfaitaire', (a as { forfaitaire?: unknown }).forfaitaire, false], ['majoree', (a as { majoree?: unknown }).majoree, false], ['minoree', (a as { minoree?: unknown }).minoree, a.type === 'AF']]
      if (a.type === 'AF' || a.type === 'AFD') {
        for (const [k, v, nullable] of amounts) {
          if (!(Number.isInteger(v) || (nullable && v === null))) errors.push(`${at} montant ${k} invalide (entier attendu)`)
        }
      } else if (a.type !== 'aucune') errors.push(`${at} amende type inconnu "${String((a as { type?: unknown }).type)}"`)
    }
    if (a?.type === 'AF' && nat === 'Contravention de classe 5') {
      // CPP R48-1 II : AF de 5e classe pour certaines contraventions — montants explicites et cohérents
      if (a.minoree !== null && !(a.minoree < a.forfaitaire)) errors.push(`${at} AF classe 5 : minoree doit être < forfaitaire`)
      if (!(a.forfaitaire < a.majoree)) errors.push(`${at} AF classe 5 : majoree doit être > forfaitaire`)
    } else if (a?.type === 'AF') {
      const m = /^Contravention de classe ([1-4])$/.exec(nat ?? '')
      const cl = m ? getAmendeClasse(nat as string) : undefined
      if (!cl || 'note' in cl) errors.push(`${at} amende AF réservée aux contraventions (classes 1 à 5)`)
      else {
        if (a.forfaitaire !== cl.forfaitaire) errors.push(`${at} AF forfaitaire ${a.forfaitaire} != ${cl.forfaitaire}`)
        if (a.majoree !== cl.majoree) errors.push(`${at} AF majoree ${a.majoree} != ${cl.majoree}`)
        if (a.minoree !== null && a.minoree !== cl.minoree) errors.push(`${at} AF minoree ${a.minoree} != ${cl.minoree}`)
      }
    } else if (a?.type === 'AFD') {
      if (nat !== 'Délit') errors.push(`${at} amende AFD réservée aux délits`)
      if (!(a.minoree < a.forfaitaire)) errors.push(`${at} AFD minoree doit être < forfaitaire`)
      if (!(a.forfaitaire < a.majoree)) errors.push(`${at} AFD majoree doit être > forfaitaire`)
    }

    const i = c.immobilisation
    if (i && (i.provisoire || i.fourriere) && !i.possible) errors.push(`${at} immobilisation provisoire ou fourrière sans possible`)
  }
  return errors
}

export function validateSynonymes(syn: Record<string, string[]>): string[] {
  const errors: string[] = []
  for (const [k, values] of Object.entries(syn)) {
    if (normalize(k) !== k || k === '') errors.push(`clé non normalisée "${k}"`)
    if (!Array.isArray(values) || values.length === 0) errors.push(`"${k}" : liste de valeurs vide`)
    else for (const v of values) {
      if (typeof v !== 'string' || v.trim() === '') errors.push(`"${k}" : valeur vide`)
      else if (normalize(v) !== v) errors.push(`"${k}" : valeur non normalisée "${v}"`)
    }
  }
  return errors
}

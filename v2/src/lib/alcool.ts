import data from '../../../src/data/alcohol-brackets.json' with { type: 'json' }

/** Mêmes règles que l'app actuelle : le fichier de barème est partagé. */
export interface ResultatAlcool {
  mesuree: number
  marge: number
  margeLibelle: string
  retenue: number
  natinf: string | null
}

const arrondi = (v: number) => Math.round(v * 1000) / 1000

export function evaluerAlcool(mesuree: number): ResultatAlcool {
  const tiers = data.margin.tiers
  const tier = tiers.find((t) => t.maxValue === null || mesuree < t.maxValue) ?? tiers[tiers.length - 1]
  const marge = tier.type === 'flat' ? tier.value : arrondi((mesuree * tier.value) / 100)
  const retenue = Math.max(0, arrondi(mesuree - marge))
  const palier = data.standardBrackets.find((b) => retenue >= b.min && (b.max === null || retenue < b.max))
  return { mesuree, marge, margeLibelle: tier.label, retenue, natinf: palier?.natinf ?? null }
}

export const SEUILS_RENFORCES: { id: string; label: string; min: number; natinf: string }[] = data.reinforcedThresholds
export const CAS_PARTICULIERS: { id: string; label: string; natinf: string }[] = data.specialCases
export const SOURCE_ALCOOL = data.source

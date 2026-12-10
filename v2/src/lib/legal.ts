import pointsData from '../../../src/data/points-rules.json' with { type: 'json' }
import amendesData from '../../../src/data/amendes-classes.json' with { type: 'json' }
import observationsData from '../../../src/data/observations.json' with { type: 'json' }
import type { NatinfEntry, Source } from './types.ts'

export interface PointsInfo {
  points: number
  source: Source
  note?: string
}

export type AmendeClasse = { minoree: number | null; forfaitaire: number; majoree: number } | { note: string }

const sources: Record<string, Source> = pointsData.sources
const pointsByNumero = new Map<string, PointsInfo>()
for (const group of pointsData.groups) {
  for (const natinf of group.natinfs) {
    if (pointsByNumero.has(natinf)) throw new Error(`Barème de points en double : ${natinf}`)
    pointsByNumero.set(natinf, { points: group.points, source: sources[group.source], note: (group as { note?: string }).note })
  }
}

export function getPoints(entry: NatinfEntry): PointsInfo | undefined {
  // La responsabilité pécuniaire ne doit jamais hériter des points du conducteur.
  if (entry.qualification.startsWith("REDEVABLE DE L'AMENDE") && /ART\.L\.121-3\b/.test(entry.definiePar)) {
    return { points: 0, source: sources.redevable,
      note: "Responsabilité pécuniaire du titulaire : aucun retrait de points. Le conducteur identifié relève d'une autre qualification." }
  }
  return pointsByNumero.get(entry.numero.trim())
}

const classes = (amendesData as { classes: Record<string, AmendeClasse> }).classes

export function getAmendeClasse(nature: string): AmendeClasse | undefined {
  return classes[nature]
}

const notes = new Map((observationsData as { entries: { natinf: string; note: string }[] }).entries.map((e) => [e.natinf, e.note]))

export function getObservation(numero: string): string | undefined {
  return notes.get(numero.trim())
}

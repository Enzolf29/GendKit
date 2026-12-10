import type { Courante } from './courantes.ts'
import { getPoints } from './legal.ts'
import type { NatinfEntry } from './types.ts'

export interface Badge {
  kind: 'points' | 'amende' | 'retention' | 'immobilisation'
  valeur: string
  libelle: string
  ton: 'danger' | 'neutre'
}

/** Repères affichés sur un résultat : uniquement les données vérifiées et présentes. */
export function badgesFor(entry: NatinfEntry, courante?: Courante): Badge[] {
  const out: Badge[] = []
  const pts = getPoints(entry)
  if (pts) {
    out.push(pts.points === 0
      ? { kind: 'points', valeur: '0', libelle: 'point', ton: 'neutre' }
      : { kind: 'points', valeur: `−${pts.points}`, libelle: 'points', ton: 'danger' })
  }
  if (!courante) return out
  const a = courante.amende
  if (a?.type === 'AF') out.push({ kind: 'amende', valeur: `${a.forfaitaire} €`, libelle: 'forfaitaire', ton: 'neutre' })
  if (a?.type === 'AFD') out.push({ kind: 'amende', valeur: `${a.forfaitaire} €`, libelle: 'AFD', ton: 'neutre' })
  if (courante.retention?.possible) out.push({ kind: 'retention', valeur: 'Possible', libelle: 'rétention', ton: 'danger' })
  const im = courante.immobilisation
  if (im?.possible) {
    out.push({ kind: 'immobilisation', valeur: 'Possible', libelle: im.provisoire ? 'immobilisation provisoire' : 'immobilisation', ton: 'danger' })
  }
  return out
}

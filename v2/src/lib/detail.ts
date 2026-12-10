import { SOURCES, type Courante } from './courantes.ts'
import { getAmendeClasse, getPoints } from './legal.ts'
import type { NatinfEntry, Source } from './types.ts'

export interface SanctionLine {
  titre: string
  texte: string
  source?: Source
}

const euros = (m: number | null, f: number, M: number) =>
  [m !== null ? `Minorée ${m} €` : null, `Forfaitaire ${f} €`, `Majorée ${M} €`].filter(Boolean).join(' · ')

const withPrecision = (base: string, precision?: string) => (precision ? `${base} ${precision}` : base)

/** Lignes « Sanctions » de la fiche, dans l'ordre d'affichage ; une donnée absente ne produit aucune ligne. */
export function sanctionsFor(entry: NatinfEntry, courante?: Courante): SanctionLine[] {
  const out: SanctionLine[] = []
  const src = (id: string) => SOURCES[id]
  const a = courante?.amende
  if (a?.type === 'AF') out.push({ titre: 'Amende', texte: euros(a.minoree, a.forfaitaire, a.majoree), source: src(a.source) })
  else if (a?.type === 'AFD') {
    out.push({ titre: 'Amende forfaitaire délictuelle', texte: withPrecision(euros(a.minoree, a.forfaitaire, a.majoree) + '.', a.exclusions), source: src(a.source) })
  } else if (a?.type === 'aucune') out.push({ titre: 'Amende', texte: a.precision, source: src(a.source) })
  else {
    const classe = getAmendeClasse(entry.nature)
    if (classe && 'note' in classe) out.push({ titre: 'Amende', texte: classe.note })
    else if (classe) {
      out.push({ titre: 'Amende', texte: `${euros(classe.minoree, classe.forfaitaire, classe.majoree)}. Barème de la classe — l'éligibilité à l'amende forfaitaire n'a pas été vérifiée pour ce NATINF.` })
    }
  }
  const pts = getPoints(entry)
  if (pts) {
    const t = pts.points === 0 ? 'Aucun retrait de points' : `${pts.points} point${pts.points > 1 ? 's' : ''}`
    out.push({ titre: 'Retrait de points', texte: withPrecision(t, pts.note), source: pts.source })
  }
  if (!courante) return out
  const r = courante.retention
  if (r) out.push({ titre: 'Rétention du permis', texte: withPrecision(r.possible ? 'Possible.' : 'Non.', r.precision), source: src(r.source) })
  const s = courante.suspension
  if (s) out.push({ titre: 'Suspension', texte: s.texte, source: src(s.source) })
  const im = courante.immobilisation
  if (im) {
    let t = im.possible ? (im.provisoire ? 'Possible, dont immobilisation provisoire.' : 'Possible.') : 'Non.'
    if (im.fourriere) t += ' Mise en fourrière possible.'
    out.push({ titre: 'Immobilisation', texte: withPrecision(t, im.precision), source: src(im.source) })
  }
  return out
}

import type { ChampPve, PveFiche } from './pveTypes.ts'
import type { LastPosition } from './useLocation.ts'

/** Plaque en majuscules ; une plaque SIV (AA123AA) est mise en forme AA-123-AA, les autres formats restent tels quels. */
export function formatPlaque(saisie: string): string {
  const brut = saisie.toUpperCase().replace(/\s+/g, '')
  const siv = brut.replace(/-/g, '')
  if (/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(siv)) return `${siv.slice(0, 2)}-${siv.slice(2, 5)}-${siv.slice(5)}`
  return brut
}

export function nouvelleFiche(now: Date, position: LastPosition | null): PveFiche {
  const iso = now.toISOString()
  return {
    createdAt: iso,
    updatedAt: iso,
    heure: iso,
    plaque: '',
    natinfs: [],
    observations: '',
    lieu: position
      ? {
          lat: position.lat,
          lng: position.lng,
          accuracy: position.accuracy,
          capturedAt: new Date(position.capturedAt).toISOString(),
          ...(position.address ? { adresse: position.address } : {}),
        }
      : null,
    reporte: {},
    statut: 'en-cours',
  }
}

/** Champs remplis, dans l'ordre de la ressaisie. */
export function champsARemplir(f: PveFiche): ChampPve[] {
  const out: ChampPve[] = []
  if (f.natinfs.length) out.push('infraction')
  if (f.plaque.trim()) out.push('plaque')
  if (f.heure) out.push('date')
  if (f.lieu && (f.lieu.adresse || f.lieu.lat !== undefined)) out.push('lieu')
  if (f.observations.trim()) out.push('observations')
  return out
}

/** Reportée quand l'infraction est saisie et que tous les champs remplis sont cochés. */
export function estReportee(f: PveFiche): boolean {
  const champs = champsARemplir(f)
  return champs.includes('infraction') && champs.every((c) => f.reporte[c])
}

export function trierFiches(fiches: PveFiche[]): PveFiche[] {
  const rang = (f: PveFiche) => (f.statut === 'en-cours' ? 0 : 1)
  return [...fiches].sort((a, b) => rang(a) - rang(b) || b.heure.localeCompare(a.heure))
}

export function aCompleterAdresse(f: PveFiche): boolean {
  return Boolean(f.lieu && f.lieu.lat !== undefined && f.lieu.lng !== undefined && !f.lieu.adresse && !f.lieu.manuel)
}

/** « 10/12/2026 à 14h05 » (heure locale). */
export function formatDateHeure(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} à ${p(d.getHours())}h${p(d.getMinutes())}`
}

/** ISO → valeur d'un champ datetime-local, et retour. */
export const versChampDate = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
export const depuisChampDate = (v: string) => new Date(v).toISOString()

/** Fiche créée depuis un calcul : infraction et détail de la mesure déjà remplis. */
export function ficheDepuisCalcul(
  now: Date,
  position: LastPosition | null,
  natinf: { numero: string; qualification: string },
  observation: string,
): PveFiche {
  return { ...nouvelleFiche(now, position), natinfs: [natinf], observations: observation }
}

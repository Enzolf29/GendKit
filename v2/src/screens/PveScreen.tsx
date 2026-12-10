import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { IconChevron, IconPlus } from '../components/icons.tsx'
import { db } from '../lib/db.ts'
import { reverseGeocode } from '../lib/location.ts'
import { aCompleterAdresse, formatDateHeure, nouvelleFiche, trierFiches } from '../lib/pve.ts'
import { creerFiche } from '../lib/pveStore.ts'
import type { PveFiche } from '../lib/pveTypes.ts'
import type { LocationState } from '../lib/useLocation.ts'
import '../styles/pve.css'

interface Props {
  loc: LocationState
  onOpen: (id: number) => void
}

function Carte({ f, onOpen }: { f: PveFiche; onOpen: (id: number) => void }) {
  return (
    <li>
      <button type="button" className="pve-carte" onClick={() => onOpen(f.id!)}>
        <div className="pve-carte-main">
          <span className="pve-carte-plaque">{f.plaque || 'Plaque non saisie'}</span>
          {f.natinfs.length ? (
            <span className="pve-carte-inf">
              <b>{f.natinfs.map((n) => n.numero).join(', ')}</b> {f.natinfs[0].qualification}
            </span>
          ) : (
            <span className="pve-carte-inf muted">Infraction non choisie</span>
          )}
          <span className="muted small">
            {formatDateHeure(f.heure)}
            {f.lieu?.adresse ? ` · ${f.lieu.adresse}` : ''}
          </span>
        </div>
        <IconChevron className="chevron" size={18} />
      </button>
    </li>
  )
}

export default function PveScreen({ loc, onOpen }: Props) {
  const fiches = useLiveQuery(() => db.pveFiches.toArray(), [])

  // Adresse complétée pour les fiches créées hors réseau.
  useEffect(() => {
    const completer = async () => {
      const aFaire = (await db.pveFiches.toArray()).filter(aCompleterAdresse)
      for (const f of aFaire) {
        const adresse = await reverseGeocode(f.lieu!.lat!, f.lieu!.lng!)
        if (adresse) await db.pveFiches.update(f.id!, { lieu: { ...f.lieu!, adresse } })
      }
    }
    void completer()
    window.addEventListener('online', completer)
    return () => window.removeEventListener('online', completer)
  }, [])

  if (!fiches) return null
  const triees = trierFiches(fiches)
  const enCours = triees.filter((f) => f.statut === 'en-cours')
  const reportees = triees.filter((f) => f.statut === 'reportee')

  const nouveau = async () => {
    const position =
      loc.lat !== undefined && loc.lng !== undefined
        ? { lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy ?? 0, capturedAt: loc.capturedAt ?? Date.now(), address: loc.address }
        : null
    loc.refresh()
    onOpen(await creerFiche(nouvelleFiche(new Date(), position)))
  }

  return (
    <div className="stack">
      <button type="button" className="nouveau-pve" onClick={nouveau}>
        <IconPlus size={22} /> Nouveau PVE
      </button>
      {enCours.length === 0 ? (
        <p className="empty muted">Aucune fiche en cours.</p>
      ) : (
        <section>
          <h2 className="section-title">En cours ({enCours.length})</h2>
          <ul className="card result-list">{enCours.map((f) => <Carte key={f.id} f={f} onOpen={onOpen} />)}</ul>
        </section>
      )}
      {reportees.length > 0 && (
        <details className="historique">
          <summary className="section-title">Historique — reportées ({reportees.length})</summary>
          <ul className="card result-list">{reportees.map((f) => <Carte key={f.id} f={f} onOpen={onOpen} />)}</ul>
        </details>
      )}
    </div>
  )
}

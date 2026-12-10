import { useDeferredValue, useState } from 'react'
import { useBackClose } from '../lib/backStack.ts'
import { listCourantes, search, type SearchIndex } from '../lib/search.ts'
import type { NatinfEntry } from '../lib/types.ts'
import { ResultRow } from './ResultItems.tsx'
import { IconBack, IconClose, IconSearch } from './icons.tsx'

interface Props {
  index: SearchIndex | null
  byNumero: Map<string, NatinfEntry>
  onPick: (entry: NatinfEntry) => void
  onClose: () => void
}

/** Recherche d'infraction en plein écran, pour l'ajouter à une fiche PVE. */
export default function InfractionPicker({ index, byNumero, onPick, onClose }: Props) {
  useBackClose(true, onClose)
  const [q, setQ] = useState('')
  const deferred = useDeferredValue(q)
  const results = index ? (deferred.trim() ? search(index, deferred, 40) : listCourantes(index).slice(0, 30)) : []

  return (
    <div className="picker">
      <header className="screen-header">
        <button type="button" className="icon-btn" aria-label="Retour" onClick={() => history.back()}>
          <IconBack />
        </button>
        <h1>Ajouter une infraction</h1>
      </header>
      <label className="search-field">
        <IconSearch size={20} />
        <input
          type="search"
          autoFocus
          enterKeyHint="search"
          placeholder="Ex. : portable, feu grillé, 23800"
          aria-label="Rechercher une infraction"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q && (
          <button type="button" className="icon-btn clear-btn" aria-label="Effacer" onClick={() => setQ('')}>
            <IconClose size={18} />
          </button>
        )}
      </label>
      {!index && <p className="muted">Chargement de la nomenclature…</p>}
      {index && (
        <>
          {!deferred.trim() && <h2 className="section-title">Les plus courantes</h2>}
          {results.length === 0 ? (
            <p className="empty muted">Aucune infraction trouvée.</p>
          ) : (
            <ul className="card result-list">
              {results.map((r) => (
                <ResultRow
                  key={r.entry.numero}
                  r={r}
                  onOpen={(numero) => {
                    const e = byNumero.get(numero)
                    if (e) onPick(e)
                    history.back()
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

import { useDeferredValue } from 'react'
import FavoritesView from '../components/FavoritesView.tsx'
import { ResultCard, ResultRow } from '../components/ResultItems.tsx'
import { IconClose, IconSearch } from '../components/icons.tsx'
import { THEMES, type ThemeId } from '../lib/courantes.ts'
import { listCourantes, search, type SearchIndex } from '../lib/search.ts'
import { usePersistentState } from '../lib/storage.ts'
import type { NatinfEntry } from '../lib/types.ts'
import '../styles/infractions.css'

interface Props {
  index: SearchIndex | null
  byNumero: Map<string, NatinfEntry>
  status: 'loading' | 'ready' | 'error'
  retry: () => void
  onOpen: (numero: string) => void
}

export default function InfractionsScreen({ index, byNumero, status, retry, onOpen }: Props) {
  const [mode, setMode] = usePersistentState<'recherche' | 'favoris'>('infractions-mode', 'recherche')
  const [query, setQuery] = usePersistentState('infractions-query', '')
  const [theme, setTheme] = usePersistentState<ThemeId | ''>('infractions-theme', '')
  const deferred = useDeferredValue(query)

  const switcher = (
    <div className="segmented mode-switch" role="group" aria-label="Affichage">
      <button type="button" aria-pressed={mode === 'recherche'} onClick={() => setMode('recherche')}>Rechercher</button>
      <button type="button" aria-pressed={mode === 'favoris'} onClick={() => setMode('favoris')}>Favoris</button>
    </div>
  )
  if (mode === 'favoris') {
    return (
      <div className="stack">
        {switcher}
        <FavoritesView byNumero={byNumero} onOpen={onOpen} />
      </div>
    )
  }

  return (
    <div className="stack">
      {switcher}
      <label className="search-field">
        <IconSearch size={20} />
        <input
          type="search"
          enterKeyHint="search"
          autoFocus
          placeholder="Ex. : portable, feu grillé, 23800"
          aria-label="Rechercher une infraction"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" className="icon-btn clear-btn" aria-label="Effacer" onClick={() => setQuery('')}>
            <IconClose size={18} />
          </button>
        )}
      </label>

      {status === 'error' ? (
        <div className="card">
          <p className="card-title">Nomenclature indisponible</p>
          <p className="muted">Reconnectez-vous une fois : la liste des infractions sera ensuite gardée sur le téléphone.</p>
          <button type="button" className="primary-btn" onClick={retry}>Réessayer</button>
        </div>
      ) : !index ? (
        <div className="card skeleton" aria-busy="true">Chargement de la nomenclature…</div>
      ) : deferred.trim() ? (
        <Results index={index} query={deferred} onOpen={onOpen} />
      ) : (
        <>
          <div className="chips" role="group" aria-label="Thèmes">
            <button type="button" aria-pressed={theme === ''} onClick={() => setTheme('')}>Toutes</button>
            {THEMES.map((t) => (
              <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{t.label}</button>
            ))}
          </div>
          <section>
            <h2 className="section-title">{theme ? THEMES.find((t) => t.id === theme)?.label : 'Les plus courantes'}</h2>
            <ul className="card result-list">
              {listCourantes(index, theme || undefined).map((r) => <ResultRow key={r.entry.numero} r={r} onOpen={onOpen} />)}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}

function Results({ index, query, onOpen }: { index: SearchIndex; query: string; onOpen: (n: string) => void }) {
  const results = search(index, query)
  if (results.length === 0) {
    return <p className="empty muted">Aucune infraction trouvée. Essayez un autre mot ou le numéro NATINF.</p>
  }
  const [first, ...rest] = results
  return (
    <>
      <ResultCard r={first} onOpen={onOpen} />
      {rest.length > 0 && (
        <ul className="card result-list">
          {rest.map((r) => <ResultRow key={r.entry.numero} r={r} onOpen={onOpen} />)}
        </ul>
      )}
    </>
  )
}

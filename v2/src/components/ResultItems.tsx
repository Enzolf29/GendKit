import { badgesFor } from '../lib/badges.ts'
import { natureShort } from '../lib/natinfData.ts'
import type { SearchResult } from '../lib/search.ts'
import { IconChevron } from './icons.tsx'

function Heading({ r }: { r: SearchResult }) {
  return (
    <div className="result-head">
      <span className="natinf">NATINF {r.entry.numero}</span>
      <span className="nature-chip">{natureShort(r.entry.nature)}</span>
    </div>
  )
}

/** Premier résultat : titre courant, intitulé officiel et repères en grille. */
export function ResultCard({ r, onOpen }: { r: SearchResult; onOpen: (numero: string) => void }) {
  const badges = badgesFor(r.entry, r.courante)
  return (
    <button type="button" className="card result-card" onClick={() => onOpen(r.entry.numero)}>
      <Heading r={r} />
      <span className="result-title">{r.courante?.titre ?? r.entry.qualification}</span>
      {r.courante && <span className="result-official">{r.entry.qualification}</span>}
      {badges.length > 0 && (
        <span className="badges">
          {badges.map((b) => (
            <span key={b.kind} className={`badge badge-${b.ton}`}>
              <span className="badge-value">{b.valeur}</span>
              <span className="badge-label">{b.libelle}</span>
            </span>
          ))}
        </span>
      )}
    </button>
  )
}

/** Résultat suivant, en ligne compacte : seul le repère de points reste visible. */
export function ResultRow({ r, onOpen }: { r: SearchResult; onOpen: (numero: string) => void }) {
  const pts = badgesFor(r.entry).find((b) => b.kind === 'points')
  return (
    <li>
      <button type="button" className="result-row" onClick={() => onOpen(r.entry.numero)}>
        <span className="result-row-main">
          <Heading r={r} />
          <span className="result-row-title">{r.courante?.titre ?? r.entry.qualification}</span>
        </span>
        {pts && <span className={`pts pts-${pts.ton}`}>{pts.valeur} pt{pts.valeur === '−1' || pts.valeur === '0' ? '' : 's'}</span>}
        <IconChevron size={18} className="chevron" />
      </button>
    </li>
  )
}

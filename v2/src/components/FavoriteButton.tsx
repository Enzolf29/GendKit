import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db.ts'
import { setFavoriteFolder, toggleFavorite } from '../lib/favorites.ts'
import type { NatinfEntry } from '../lib/types.ts'
import { IconStar } from './icons.tsx'

/** Étoile de la fiche, et choix du dossier une fois l'infraction en favori. */
export default function FavoriteButton({ entry }: { entry: NatinfEntry }) {
  const fav = useLiveQuery(() => db.favorites.where('natinf').equals(entry.numero).first(), [entry.numero])
  const folders = useLiveQuery(() => db.favoriteFolders.orderBy('name').toArray(), []) ?? []
  const on = Boolean(fav)
  return (
    <>
      {on && folders.length > 0 && (
        <select
          className="folder-select"
          aria-label="Dossier"
          value={fav?.folderId ?? ''}
          onChange={(e) => setFavoriteFolder(entry.numero, e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Sans dossier</option>
          {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      )}
      <button
        type="button"
        className="icon-btn star-btn"
        aria-pressed={on}
        aria-label={on ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        onClick={() => toggleFavorite(entry)}
      >
        <IconStar filled={on} />
      </button>
    </>
  )
}

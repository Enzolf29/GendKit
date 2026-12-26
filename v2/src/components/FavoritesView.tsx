import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getCourante } from '../lib/courantes.ts'
import { db } from '../lib/db.ts'
import { createFolder, deleteFolder, renameFolder } from '../lib/favorites.ts'
import { groupFavorites } from '../lib/favoritesGroup.ts'
import type { Favorite, FavoriteFolder } from '../lib/favoriteTypes.ts'
import { usePersistentState } from '../lib/storage.ts'
import type { NatinfEntry } from '../lib/types.ts'
import { ResultRow } from './ResultItems.tsx'
import { IconChevron, IconPlus, IconStar } from './icons.tsx'

interface Props {
  byNumero: Map<string, NatinfEntry>
  onOpen: (numero: string) => void
}

const cle = (folder: FavoriteFolder | null) => (folder ? `d${folder.id}` : 'sans')

function Dossier(props: Props & { folder: FavoriteFolder | null; items: Favorite[]; ouvert: boolean; onToggle: () => void }) {
  const { folder, items, ouvert, onToggle, byNumero, onOpen } = props
  const nom = folder?.name ?? 'Sans dossier'
  return (
    <section className={`card dossier${ouvert ? ' ouvert' : ''}`}>
      <button type="button" className="dossier-tete" aria-expanded={ouvert} onClick={onToggle}>
        <IconChevron size={18} className="dossier-chevron" />
        <span className="dossier-nom">{nom}</span>
        <span className="dossier-nb">{items.length}</span>
      </button>
      {ouvert && (
        <div className="dossier-corps">
          {items.length === 0 ? (
            <p className="muted small dossier-vide">Dossier vide. Pour y ranger une infraction, ouvre sa fiche, touche l'étoile puis choisis ce dossier.</p>
          ) : (
            <ul className="result-list">
              {items.map((f) => {
                const entry = byNumero.get(f.natinf)
                if (!entry) {
                  return (
                    <li key={f.natinf} className="orphan">
                      <span className="natinf">NATINF {f.natinf}</span>
                      <span className="result-row-title">{f.qualification}</span>
                      <span className="muted small">absent de la nomenclature en vigueur</span>
                    </li>
                  )
                }
                return <ResultRow key={f.natinf} r={{ entry, courante: getCourante(f.natinf) }} onOpen={onOpen} />
              })}
            </ul>
          )}
          {folder && (
            <div className="dossier-actions">
              <button type="button" className="lien-btn" onClick={() => {
                const n = prompt('Nouveau nom du dossier', folder.name)
                if (n) renameFolder(folder.id!, n)
              }}>Renommer</button>
              <button type="button" className="lien-btn danger" onClick={() => {
                if (confirm(`Supprimer le dossier « ${folder.name} » ? Ses favoris passeront « Sans dossier ».`)) deleteFolder(folder.id!)
              }}>Supprimer le dossier</button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default function FavoritesView({ byNumero, onOpen }: Props) {
  const folders = useLiveQuery(() => db.favoriteFolders.toArray(), [])
  const favorites = useLiveQuery(() => db.favorites.toArray(), [])
  // Dossiers dépliés (réduits par défaut : on voit d'abord la liste des dossiers).
  const [ouverts, setOuverts] = usePersistentState<string[]>('favoris-ouverts', [])
  const [creation, setCreation] = useState(false)
  const [nom, setNom] = useState('')
  if (!folders || !favorites) return null

  const groups = groupFavorites(folders, favorites)
  const toggle = (k: string) => setOuverts(ouverts.includes(k) ? ouverts.filter((x) => x !== k) : [...ouverts, k])
  const toutOuvert = groups.length > 0 && groups.every((g) => ouverts.includes(cle(g.folder)))
  const ajouter = async () => {
    if (!nom.trim()) return
    const id = await createFolder(nom)
    setOuverts([...ouverts, `d${id}`])
    setNom('')
    setCreation(false)
  }

  return (
    <div className="stack">
      {favorites.length === 0 ? (
        <div className="empty favoris-vide">
          <IconStar size={28} />
          <p>Aucun favori pour l'instant.</p>
          <p className="muted small">Ouvre la fiche d'une infraction et touche l'étoile pour l'ajouter ici.</p>
        </div>
      ) : (
        <div className="favoris-barre">
          <span className="muted small">
            {favorites.length} favori{favorites.length > 1 ? 's' : ''} · {folders.length} dossier{folders.length > 1 ? 's' : ''}
          </span>
          <button type="button" className="lien-btn" onClick={() => setOuverts(toutOuvert ? [] : groups.map((g) => cle(g.folder)))}>
            {toutOuvert ? 'Tout réduire' : 'Tout déplier'}
          </button>
        </div>
      )}

      <div className="dossiers">
      {groups.map(({ folder, items }) => (
        <Dossier key={cle(folder)} folder={folder} items={items} ouvert={ouverts.includes(cle(folder))} onToggle={() => toggle(cle(folder))} byNumero={byNumero} onOpen={onOpen} />
      ))}
      </div>

      {creation ? (
        <form className="new-folder" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
          <input autoFocus value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom du dossier" aria-label="Nom du nouveau dossier" />
          <button type="submit" className="primary-btn" disabled={!nom.trim()}>Créer</button>
        </form>
      ) : (
        <button type="button" className="ajout-btn" onClick={() => setCreation(true)}>
          <IconPlus size={18} /> Nouveau dossier
        </button>
      )}
    </div>
  )
}

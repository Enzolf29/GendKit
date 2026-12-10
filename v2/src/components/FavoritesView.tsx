import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getCourante } from '../lib/courantes.ts'
import { db } from '../lib/db.ts'
import { createFolder, deleteFolder } from '../lib/favorites.ts'
import { groupFavorites } from '../lib/favoritesGroup.ts'
import type { NatinfEntry } from '../lib/types.ts'
import { ResultRow } from './ResultItems.tsx'
import { IconClose } from './icons.tsx'

interface Props {
  byNumero: Map<string, NatinfEntry>
  onOpen: (numero: string) => void
}

export default function FavoritesView({ byNumero, onOpen }: Props) {
  const folders = useLiveQuery(() => db.favoriteFolders.toArray(), [])
  const favorites = useLiveQuery(() => db.favorites.toArray(), [])
  const [nom, setNom] = useState('')
  if (!folders || !favorites) return null

  const add = async () => {
    if (!nom.trim()) return
    await createFolder(nom)
    setNom('')
  }
  const groups = groupFavorites(folders, favorites)

  return (
    <div className="stack">
      {favorites.length === 0 && (
        <p className="empty muted">Aucun favori. Touchez l'étoile d'une fiche pour l'ajouter ici.</p>
      )}
      {groups.map(({ folder, items }) => (
        <section key={folder?.id ?? 'sans'}>
          <div className="folder-head">
            <h2 className="section-title">{folder?.name ?? 'Sans dossier'}</h2>
            {folder && (
              <button
                type="button"
                className="icon-btn"
                aria-label={`Supprimer le dossier ${folder.name}`}
                onClick={() => {
                  if (confirm(`Supprimer le dossier « ${folder.name} » ? Ses favoris passeront « Sans dossier ».`)) deleteFolder(folder.id!)
                }}
              >
                <IconClose size={16} />
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="muted small folder-empty">Dossier vide.</p>
          ) : (
            <ul className="card result-list">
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
        </section>
      ))}
      <form className="new-folder" onSubmit={(e) => { e.preventDefault(); add() }}>
        <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nouveau dossier" aria-label="Nom du nouveau dossier" />
        <button type="submit" className="primary-btn" disabled={!nom.trim()}>Créer</button>
      </form>
    </div>
  )
}

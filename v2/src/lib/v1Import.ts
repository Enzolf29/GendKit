import { useEffect } from 'react'
import { db } from './db.ts'
import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'
import { storageKey } from './storage.ts'
import { mapV1Favorites, mapV1Pve, type V1PveDraft, type V1PvePhoto } from './v1Map.ts'

const V1_DB = 'gendkit'
const DONE_KEY = storageKey('v1-import-done')

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

interface V1Data {
  folders: FavoriteFolder[]
  favorites: Favorite[]
  drafts: V1PveDraft[]
  photos: V1PvePhoto[]
}

/**
 * Lit les favoris et les PVE de l'app actuelle sans jamais rien y écrire.
 * La base n'est ouverte que si elle existe déjà : l'ouvrir sinon la créerait.
 */
export async function readV1(): Promise<V1Data | null> {
  if (!indexedDB.databases) return null
  const dbs = await indexedDB.databases()
  if (!dbs.some((d) => d.name === V1_DB)) return null
  const open = indexedDB.open(V1_DB)
  // Garde-fou : si la base disparaît entre-temps, on abandonne l'ouverture au lieu de la créer.
  open.onupgradeneeded = () => open.transaction?.abort()
  let v1: IDBDatabase
  try {
    v1 = await request(open)
  } catch {
    return null
  }
  try {
    const names = Array.from(v1.objectStoreNames)
    const wanted = ['favoriteFolders', 'favorites', 'pveDrafts', 'pvePhotos'].filter((n) => names.includes(n))
    if (!wanted.length) return null
    const tx = v1.transaction(wanted, 'readonly')
    const all = async <T,>(name: string): Promise<T[]> =>
      wanted.includes(name) ? request(tx.objectStore(name).getAll() as IDBRequest<T[]>) : []
    const [folders, favorites, drafts, photos] = await Promise.all([
      all<FavoriteFolder>('favoriteFolders'),
      all<Favorite>('favorites'),
      all<V1PveDraft>('pveDrafts'),
      all<V1PvePhoto>('pvePhotos'),
    ])
    return { folders, favorites, drafts, photos }
  } finally {
    v1.close()
  }
}

/** Remplace entièrement les favoris et les PVE de la bêta par ceux de l'app actuelle. */
export async function importFromV1(): Promise<'copie' | 'rien'> {
  const data = await readV1()
  if (!data) return 'rien'
  const favs = mapV1Favorites(data.folders, data.favorites)
  const pve = mapV1Pve(data.drafts, data.photos)
  await db.transaction('rw', [db.favoriteFolders, db.favorites, db.pveFiches, db.pvePhotos], async () => {
    await Promise.all([db.favorites.clear(), db.favoriteFolders.clear(), db.pveFiches.clear(), db.pvePhotos.clear()])
    await db.favoriteFolders.bulkAdd(favs.folders)
    await db.favorites.bulkAdd(favs.favorites)
    for (const { fiche, photos } of pve) {
      const ficheId = (await db.pveFiches.add(fiche)) as number
      if (photos.length) await db.pvePhotos.bulkAdd(photos.map((p) => ({ ...p, ficheId })))
    }
  })
  return 'copie'
}

/** Copie automatique, une seule fois, au premier lancement de la bêta. */
export function useV1Import() {
  useEffect(() => {
    if (localStorage.getItem(DONE_KEY)) return
    importFromV1().then(
      () => localStorage.setItem(DONE_KEY, new Date().toISOString()),
      () => {},
    )
  }, [])
}

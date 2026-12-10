import { useEffect } from 'react'
import { db } from './db.ts'
import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'
import { storageKey } from './storage.ts'
import { mapV1Favorites } from './v1Map.ts'

const V1_DB = 'gendkit'
const DONE_KEY = storageKey('v1-import-done')

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

/**
 * Lit les favoris de l'app actuelle sans jamais rien y écrire.
 * La base n'est ouverte que si elle existe déjà : l'ouvrir sinon la créerait.
 */
export async function readV1Favorites(): Promise<{ folders: FavoriteFolder[]; favorites: Favorite[] } | null> {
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
    if (!names.includes('favorites') || !names.includes('favoriteFolders')) return null
    const tx = v1.transaction(['favoriteFolders', 'favorites'], 'readonly')
    const [folders, favorites] = await Promise.all([
      request(tx.objectStore('favoriteFolders').getAll() as IDBRequest<FavoriteFolder[]>),
      request(tx.objectStore('favorites').getAll() as IDBRequest<Favorite[]>),
    ])
    return { folders, favorites }
  } finally {
    v1.close()
  }
}

/** Remplace entièrement les favoris de la bêta par ceux de l'app actuelle. */
export async function importFromV1(): Promise<'copie' | 'rien'> {
  const data = await readV1Favorites()
  if (!data) return 'rien'
  const mapped = mapV1Favorites(data.folders, data.favorites)
  await db.transaction('rw', db.favoriteFolders, db.favorites, async () => {
    await db.favorites.clear()
    await db.favoriteFolders.clear()
    await db.favoriteFolders.bulkAdd(mapped.folders)
    await db.favorites.bulkAdd(mapped.favorites)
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

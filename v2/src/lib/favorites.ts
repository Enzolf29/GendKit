import { db } from './db.ts'
import type { NatinfEntry } from './types.ts'

export async function createFolder(name: string): Promise<number> {
  return db.favoriteFolders.add({ name: name.trim(), createdAt: new Date().toISOString() }) as Promise<number>
}

export async function deleteFolder(id: number): Promise<void> {
  await db.transaction('rw', db.favoriteFolders, db.favorites, async () => {
    await db.favoriteFolders.delete(id)
    // Les favoris du dossier supprimé repassent « Sans dossier » plutôt que d'être perdus.
    await db.favorites.where('folderId').equals(id).modify({ folderId: null })
  })
}

/** Ajoute ou retire le favori ; renvoie le nouvel état. */
export async function toggleFavorite(entry: NatinfEntry): Promise<boolean> {
  const existing = await db.favorites.where('natinf').equals(entry.numero).first()
  if (existing) {
    await db.favorites.delete(existing.id!)
    return false
  }
  await db.favorites.add({ natinf: entry.numero, qualification: entry.qualification, folderId: null, addedAt: new Date().toISOString() })
  return true
}

export async function setFavoriteFolder(natinf: string, folderId: number | null): Promise<void> {
  await db.favorites.where('natinf').equals(natinf).modify({ folderId })
}

export async function renameFolder(id: number, name: string): Promise<void> {
  if (name.trim()) await db.favoriteFolders.update(id, { name: name.trim() })
}

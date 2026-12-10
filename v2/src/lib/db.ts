import Dexie, { type EntityTable } from 'dexie'
import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'
import type { PveFiche, PvePhoto } from './pveTypes.ts'
import { DB_NAME } from './storage.ts'

export const db = new Dexie(DB_NAME) as Dexie & {
  favoriteFolders: EntityTable<FavoriteFolder, 'id'>
  favorites: EntityTable<Favorite, 'id'>
  pveFiches: EntityTable<PveFiche, 'id'>
  pvePhotos: EntityTable<PvePhoto, 'id'>
}

db.version(1).stores({
  favoriteFolders: '++id, name',
  favorites: '++id, &natinf, folderId',
})

db.version(2).stores({
  pveFiches: '++id, statut, updatedAt',
  pvePhotos: '++id, ficheId',
})

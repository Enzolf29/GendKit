import Dexie, { type EntityTable } from 'dexie'
import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'
import { DB_NAME } from './storage.ts'

export const db = new Dexie(DB_NAME) as Dexie & {
  favoriteFolders: EntityTable<FavoriteFolder, 'id'>
  favorites: EntityTable<Favorite, 'id'>
}

db.version(1).stores({
  favoriteFolders: '++id, name',
  favorites: '++id, &natinf, folderId',
})

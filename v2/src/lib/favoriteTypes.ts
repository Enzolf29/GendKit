export interface FavoriteFolder {
  id?: number
  name: string
  createdAt: string
}

export interface Favorite {
  id?: number
  natinf: string
  qualification: string
  folderId: number | null
  addedAt: string
}

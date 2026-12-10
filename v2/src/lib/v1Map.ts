import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'

/** Prépare une copie des favoris de l'app actuelle : dossiers renumérotés, doublons réduits au plus ancien. */
export function mapV1Favorites(folders: FavoriteFolder[], favorites: Favorite[]): { folders: FavoriteFolder[]; favorites: Favorite[] } {
  const newId = new Map<number | undefined, number>()
  const outFolders = folders.map((f, i) => {
    newId.set(f.id, i + 1)
    return { id: i + 1, name: f.name, createdAt: f.createdAt }
  })
  const oldest = new Map<string, Favorite>()
  for (const f of [...favorites].sort((a, b) => a.addedAt.localeCompare(b.addedAt))) {
    if (!oldest.has(f.natinf)) oldest.set(f.natinf, f)
  }
  const outFavorites = [...oldest.values()].map((f) => ({
    natinf: f.natinf,
    qualification: f.qualification,
    folderId: f.folderId === null ? null : (newId.get(f.folderId) ?? null),
    addedAt: f.addedAt,
  }))
  return { folders: outFolders, favorites: outFavorites }
}

import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'

const byName = (a: FavoriteFolder, b: FavoriteFolder) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base', numeric: true })
const byNatinf = (a: Favorite, b: Favorite) => Number(a.natinf) - Number(b.natinf)

/** Dossiers par ordre alphabétique (vides compris), « Sans dossier » en dernier s'il contient quelque chose. */
export function groupFavorites(folders: FavoriteFolder[], favorites: Favorite[]): { folder: FavoriteFolder | null; items: Favorite[] }[] {
  const groups = [...folders].sort(byName).map((folder) => ({
    folder: folder as FavoriteFolder | null,
    items: favorites.filter((f) => f.folderId === folder.id).sort(byNatinf),
  }))
  const known = new Set(folders.map((f) => f.id))
  const loose = favorites.filter((f) => f.folderId === null || !known.has(f.folderId)).sort(byNatinf)
  if (loose.length) groups.push({ folder: null, items: loose })
  return groups
}

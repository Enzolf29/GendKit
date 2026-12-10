import type { Favorite, FavoriteFolder } from './favoriteTypes.ts'
import { formatPlaque } from './pve.ts'
import type { PveFiche, PveLieu, PvePhoto } from './pveTypes.ts'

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

export interface V1PveDraft {
  id?: number
  createdAt: string
  updatedAt: string
  heure: string
  immatriculation: string
  natinfs: { numero: string; qualification: string }[]
  observations: string
  lieu: PveLieu | null
  statut: 'brouillon' | 'archive'
}
export interface V1PvePhoto {
  id?: number
  draftId: number
  blob: Blob
  name: string
  createdAt: string
}

/** Fiches PVE de l'app actuelle → fiches de la bêta, avec leurs photos (ficheId fixé à l'insertion). */
export function mapV1Pve(drafts: V1PveDraft[], photos: V1PvePhoto[]): { fiche: PveFiche; photos: Omit<PvePhoto, 'ficheId'>[] }[] {
  return drafts.map((d) => ({
    fiche: {
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      heure: d.heure,
      plaque: formatPlaque(d.immatriculation ?? ''),
      natinfs: (d.natinfs ?? []).map((n) => ({ numero: n.numero, qualification: n.qualification })),
      observations: d.observations ?? '',
      lieu: d.lieu ?? null,
      reporte: {},
      statut: d.statut === 'archive' ? 'reportee' : 'en-cours',
    },
    photos: photos.filter((p) => p.draftId === d.id).map((p) => ({ blob: p.blob, createdAt: p.createdAt })),
  }))
}

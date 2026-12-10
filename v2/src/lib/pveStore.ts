import { db } from './db.ts'
import { estReportee } from './pve.ts'
import type { PveFiche } from './pveTypes.ts'
import { compresser } from './photos.ts'

export async function creerFiche(f: PveFiche): Promise<number> {
  return db.pveFiches.add(f) as Promise<number>
}

/** Enregistre la fiche ; le statut suit les cases « reporté ». */
export async function enregistrerFiche(f: PveFiche): Promise<void> {
  await db.pveFiches.put({ ...f, statut: estReportee(f) ? 'reportee' : 'en-cours', updatedAt: new Date().toISOString() })
}

export async function supprimerFiche(id: number): Promise<void> {
  await db.transaction('rw', db.pveFiches, db.pvePhotos, async () => {
    await db.pvePhotos.where('ficheId').equals(id).delete()
    await db.pveFiches.delete(id)
  })
}

export async function ajouterPhoto(ficheId: number, source: Blob | HTMLVideoElement): Promise<void> {
  let blob: Blob
  try {
    blob = await compresser(source)
  } catch {
    if (!(source instanceof Blob)) throw new Error('photo')
    blob = source
  }
  await db.pvePhotos.add({ ficheId, blob, createdAt: new Date().toISOString() })
}

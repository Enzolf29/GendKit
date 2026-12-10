import test from 'node:test'
import assert from 'node:assert/strict'
import { groupFavorites } from '../src/lib/favoritesGroup.ts'
import { mapV1Favorites } from '../src/lib/v1Map.ts'

const fav = (natinf, folderId, addedAt = '2026-01-01') => ({ natinf, qualification: `Q${natinf}`, folderId, addedAt })

test('groupFavorites : dossiers alphabétiques, vides inclus, Sans dossier en dernier', () => {
  const folders = [
    { id: 1, name: 'Zone rurale', createdAt: '' }, { id: 2, name: 'école', createdAt: '' },
    { id: 3, name: 'Alcool', createdAt: '' }, { id: 4, name: 'Bateau', createdAt: '' },
  ]
  const g = groupFavorites(folders, [fav('33362', 3), fav('1247', 3), fav('41', 3), fav('13322', null)])
  assert.deepEqual(g.map((x) => x.folder?.name ?? 'Sans dossier'), ['Alcool', 'Bateau', 'école', 'Zone rurale', 'Sans dossier'])
  assert.deepEqual(g[0].items.map((f) => f.natinf), ['41', '1247', '33362'])
  assert.equal(g[1].items.length, 0)
  assert.equal(groupFavorites(folders, [fav('41', 3)]).some((x) => x.folder === null), false)
})

test('mapV1Favorites : renumérote, remappe, dédoublonne, garde les orphelins', () => {
  const folders = [{ id: 7, name: 'Route', createdAt: 'a' }, { id: 9, name: 'Nuit', createdAt: 'b' }]
  const favorites = [
    { id: 1, ...fav('23800', 9, '2026-02-01') },
    { id: 2, ...fav('23800', 7, '2026-01-01') },
    { id: 3, ...fav('99999', null) },
    { id: 4, ...fav('210', 42) },
  ]
  const r = mapV1Favorites(folders, favorites)
  assert.deepEqual(r.folders.map((f) => [f.id, f.name]), [[1, 'Route'], [2, 'Nuit']])
  const by = new Map(r.favorites.map((f) => [f.natinf, f]))
  assert.equal(r.favorites.length, 3)
  assert.equal(by.get('23800').folderId, 1, 'le plus ancien est gardé')
  assert.equal(by.get('99999').qualification, 'Q99999')
  assert.equal(by.get('210').folderId, null, 'dossier inconnu → sans dossier')
  assert.ok(r.favorites.every((f) => f.id === undefined))
})

test('mapV1Pve : statuts, plaque et photos rattachées', async () => {
  const { mapV1Pve } = await import('../src/lib/v1Map.ts')
  const drafts = [
    { id: 10, createdAt: 'c', updatedAt: 'u', heure: '2026-11-01T08:00:00Z', immatriculation: 'ab123cd', natinfs: [{ numero: '210', qualification: 'FEU' }], observations: 'obs', lieu: { lat: 1, lng: 2, capturedAt: 'x', adresse: 'Brest' }, statut: 'brouillon' },
    { id: 11, createdAt: 'c', updatedAt: 'u', heure: '2026-10-01T08:00:00Z', immatriculation: '', natinfs: [], observations: '', lieu: null, statut: 'archive' },
  ]
  const photos = [{ id: 1, draftId: 10, blob: 'b1', name: 'p.jpg', createdAt: 'p' }, { id: 2, draftId: 99, blob: 'b2', name: 'q.jpg', createdAt: 'q' }]
  const r = mapV1Pve(drafts, photos)
  assert.equal(r.length, 2)
  assert.equal(r[0].fiche.statut, 'en-cours')
  assert.equal(r[0].fiche.plaque, 'AB-123-CD')
  assert.deepEqual(r[0].fiche.reporte, {})
  assert.equal(r[0].fiche.id, undefined)
  assert.deepEqual(r[0].photos.map((p) => p.blob), ['b1'])
  assert.equal(r[1].fiche.statut, 'reportee')
  assert.equal(r[1].photos.length, 0)
})

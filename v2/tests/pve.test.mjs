import test from 'node:test'
import assert from 'node:assert/strict'
import { aCompleterAdresse, champsARemplir, estReportee, formatPlaque, nouvelleFiche, trierFiches } from '../src/lib/pve.ts'

test('formatPlaque : SIV mis en forme, autres formats en majuscules', () => {
  assert.equal(formatPlaque('ab123cd'), 'AB-123-CD')
  assert.equal(formatPlaque(' ab-123 cd '), 'AB-123-CD')
  assert.equal(formatPlaque('1234 ab 29'), '1234AB29')
  assert.equal(formatPlaque('b-12345'), 'B-12345')
  assert.equal(formatPlaque(''), '')
})

test('nouvelleFiche : heure et lieu repris de la dernière position', () => {
  const now = new Date('2026-12-10T14:05:00Z')
  const f = nouvelleFiche(now, { lat: 48.39, lng: -4.48, accuracy: 12, capturedAt: Date.UTC(2026, 11, 10, 14, 4), address: '23 Place de la Liberté 29200 Brest' })
  assert.equal(f.heure, now.toISOString())
  assert.equal(f.statut, 'en-cours')
  assert.deepEqual(f.reporte, {})
  assert.equal(f.lieu.adresse, '23 Place de la Liberté 29200 Brest')
  assert.equal(f.lieu.lat, 48.39)
  assert.equal(nouvelleFiche(now, null).lieu, null)
  assert.equal(nouvelleFiche(now, { lat: 1, lng: 2, accuracy: 5, capturedAt: 1, address: null }).lieu.adresse, undefined)
})

const base = (o = {}) => ({ createdAt: 'a', updatedAt: 'a', heure: '2026-12-10T14:05:00Z', plaque: '', natinfs: [], observations: '', lieu: null, reporte: {}, statut: 'en-cours', ...o })

test('champsARemplir / estReportee : seuls les champs remplis comptent', () => {
  const f = base({ plaque: 'AB-123-CD', natinfs: [{ numero: '23800', qualification: 'X' }] })
  assert.deepEqual(champsARemplir(f), ['infraction', 'plaque', 'date'])
  assert.equal(estReportee(f), false)
  assert.equal(estReportee({ ...f, reporte: { infraction: true, plaque: true } }), false)
  assert.equal(estReportee({ ...f, reporte: { infraction: true, plaque: true, date: true } }), true)
  assert.equal(estReportee(base()), false, 'fiche vide jamais reportée')
})

test('trierFiches : en cours récentes d\'abord, puis reportées', () => {
  const l = trierFiches([
    base({ id: 1, statut: 'reportee', heure: '2026-12-10T10:00:00Z' }),
    base({ id: 2, heure: '2026-12-09T10:00:00Z' }),
    base({ id: 3, heure: '2026-12-10T09:00:00Z' }),
  ])
  assert.deepEqual(l.map((f) => f.id), [3, 2, 1])
})

test('aCompleterAdresse : coordonnées sans adresse', () => {
  assert.equal(aCompleterAdresse(base({ lieu: { lat: 1, lng: 2, capturedAt: 'x' } })), true)
  assert.equal(aCompleterAdresse(base({ lieu: { lat: 1, lng: 2, capturedAt: 'x', adresse: 'Brest' } })), false)
  assert.equal(aCompleterAdresse(base({ lieu: { capturedAt: 'x', manuel: true } })), false)
  assert.equal(aCompleterAdresse(base()), false)
})

test('formatDateHeure et champ date : aller-retour', async () => {
  const { formatDateHeure, versChampDate, depuisChampDate } = await import('../src/lib/pve.ts')
  const iso = new Date(2026, 11, 10, 14, 5).toISOString()
  assert.equal(formatDateHeure(iso), '10/12/2026 à 14h05')
  assert.equal(versChampDate(iso), '2026-12-10T14:05')
  assert.equal(depuisChampDate('2026-12-10T14:05'), iso)
})

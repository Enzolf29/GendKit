import test from 'node:test'
import assert from 'node:assert/strict'
import { distanceMeters, formatBanAddress, formatCoords, reverseGeocode, describeAgo, describeLocationError } from '../src/lib/location.ts'

test('Adresse au format PV', () => {
  assert.equal(formatBanAddress({ type: 'housenumber', name: '23 Place de la Liberté', postcode: '29200', city: 'Brest' }), '23 Place de la Liberté, 29200 Brest')
  assert.equal(formatBanAddress({ type: 'street', name: 'Rue de Siam', postcode: '29200', city: 'Brest' }), 'Rue de Siam, 29200 Brest')
  assert.equal(formatBanAddress({ type: 'municipality', name: 'Brest', postcode: '29200', city: 'Brest' }), '29200 Brest')
})

test('Coordonnées', () => assert.equal(formatCoords(48.3904, -4.4861), '48.39040, -4.48610'))

test('reverseGeocode : adresse trouvée', async () => {
  const fake = async () => new Response(JSON.stringify({ features: [{ properties: { type: 'housenumber', name: '23 Place de la Liberté', postcode: '29200', city: 'Brest' } }] }))
  assert.equal(await reverseGeocode(48.39, -4.48, fake), '23 Place de la Liberté, 29200 Brest')
})

test('reverseGeocode : rien, erreur ou lenteur → null', async () => {
  assert.equal(await reverseGeocode(0, 0, async () => new Response('{"features":[]}')), null)
  assert.equal(await reverseGeocode(0, 0, async () => new Response('', { status: 503 })), null)
  assert.equal(await reverseGeocode(0, 0, async () => { throw new TypeError('offline') }), null)
  assert.equal(
    await reverseGeocode(0, 0, (_u, init) => new Promise((_r, rej) => init.signal.addEventListener('abort', () => rej(new Error('abort')))), 50),
    null,
  )
})

test('Ancienneté', () => {
  assert.equal(describeAgo(0, 20_000), "à l'instant")
  assert.equal(describeAgo(0, 60_000), 'il y a 1 min')
  assert.equal(describeAgo(0, 2 * 3600_000), 'il y a 2 h')
})

test('Refus de localisation expliqué', () => assert.match(describeLocationError(1), /bloquée/i))

test('Distance entre deux positions (pour garder ou non l\'ancienne adresse)', () => {
  assert.equal(distanceMeters({ lat: 48.3904, lng: -4.4861 }, { lat: 48.3904, lng: -4.4861 }), 0)
  const d = distanceMeters({ lat: 48.3904, lng: -4.4861 }, { lat: 48.3834, lng: -4.495 })
  assert.ok(d > 950 && d < 1050, String(d))
})

test("Texte de la barre : l'indication « retour du réseau » seulement hors-ligne", async () => {
  const { describeLocationBar } = await import('../src/lib/location.ts')
  const base = { status: 'ok', address: null, lat: 48.3834, lng: -4.495, capturedAt: 0, geocoding: false }
  const offline = describeLocationBar({ ...base, online: false }, 0)
  assert.equal(offline.main, '48.38340, -4.49500')
  assert.match(offline.sub, /retour du réseau/)
  const atSea = describeLocationBar({ ...base, online: true }, 0)
  assert.equal(atSea.main, '48.38340, -4.49500')
  assert.doesNotMatch(atSea.sub, /réseau/)
  const searching = describeLocationBar({ ...base, online: true, geocoding: true }, 0)
  assert.match(searching.sub, /Recherche de l'adresse/)
  const found = describeLocationBar({ ...base, online: true, address: 'Rue de Siam, 29200 Brest' }, 60_000)
  assert.deepEqual(found, { main: 'Rue de Siam, 29200 Brest', sub: 'il y a 1 min · toucher pour actualiser' })
  const denied = describeLocationBar({ status: 'error', errorCode: 1, address: null, online: true, geocoding: false }, 0)
  assert.equal(denied.main, 'Localisation bloquée pour cette application.')
})

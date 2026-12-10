// Fonctions pures de la barre d'adresse (sans React), testées dans tests/location.test.mjs.

const REVERSE_URL = 'https://data.geopf.fr/geocodage/reverse'

export interface BanProperties {
  type: string
  name?: string
  postcode?: string
  city?: string
}

/** Adresse au format d'un PV : « 23 Place de la Liberté, 29200 Brest ». */
export function formatBanAddress(p: BanProperties): string {
  const commune = [p.postcode, p.city].filter(Boolean).join(' ')
  if (p.type === 'municipality' || !p.name) return commune
  return commune ? `${p.name}, ${commune}` : p.name
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}

/** Adresse de la Base Adresse Nationale (Géoplateforme), ou null si indisponible. */
export async function reverseGeocode(
  lat: number,
  lng: number,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 8000,
): Promise<string | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetchFn(`${REVERSE_URL}?lon=${lng}&lat=${lat}&limit=1`, { signal: controller.signal })
    if (!res.ok) return null
    const json = (await res.json()) as { features?: { properties?: BanProperties }[] }
    const props = json.features?.[0]?.properties
    return props ? formatBanAddress(props) || null : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function describeAgo(thenMs: number, nowMs: number): string {
  const minutes = Math.floor((nowMs - thenMs) / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  return `il y a ${Math.floor(minutes / 60)} h`
}

export function describeLocationError(code: number): string {
  switch (code) {
    case 1:
      return 'Localisation bloquée pour cette application.'
    case 2:
      return 'Position indisponible (GPS désactivé ou signal insuffisant).'
    case 3:
      return 'La localisation a pris trop de temps. Touchez pour réessayer.'
    default:
      return 'Impossible de récupérer la position.'
  }
}

// Texte repris de la v1 : une fois refusée, l'autorisation doit être
// réinitialisée pour le SITE dans le navigateur, aucune API ne peut la redemander.
export const LOCATION_DENIED_HELP =
  "Réinstaller l'app ou changer la permission dans les réglages Android ne suffit pas : il faut réinitialiser l'autorisation du site dans le navigateur. Ouvrez ce lien dans Brave (pas via le raccourci installé), appuyez sur l'icône à gauche de la barre d'adresse (ⓘ ou 🔒) → Autorisations → Localisation → Autoriser. Puis rechargez la page."

/** Distance en mètres entre deux positions (formule de haversine). */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)))
}

export interface LocationBarInput {
  status: 'idle' | 'locating' | 'ok' | 'error'
  address: string | null
  lat?: number
  lng?: number
  capturedAt?: number
  errorCode?: number
  online: boolean
  geocoding: boolean
}

/** Textes des deux lignes de la barre d'adresse. */
export function describeLocationBar(s: LocationBarInput, now: number): { main: string; sub: string } {
  const hasPosition = s.lat !== undefined && s.lng !== undefined
  const label = s.address ?? (hasPosition ? formatCoords(s.lat!, s.lng!) : null)
  if (!label) {
    if (s.status === 'error') return { main: describeLocationError(s.errorCode ?? 0), sub: 'Toucher pour réessayer' }
    return { main: 'Localisation…', sub: 'Recherche de la position' }
  }
  const ago = describeAgo(s.capturedAt ?? now, now)
  if (s.status === 'locating') return { main: label, sub: 'Actualisation de la position…' }
  if (s.status === 'error') return { main: label, sub: `${describeLocationError(s.errorCode ?? 0)} Dernière position ${ago}` }
  let sub = `${ago} · toucher pour actualiser`
  if (s.address === null) {
    if (s.geocoding) sub = `${ago} · Recherche de l'adresse…`
    else if (!s.online) sub += ' · adresse dès le retour du réseau'
  }
  return { main: label, sub }
}

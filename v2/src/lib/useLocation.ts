import { useCallback, useEffect, useRef, useState } from 'react'
import { distanceMeters, reverseGeocode } from './location.ts'

// En dessous de cette distance, l'adresse précédente reste valable pendant
// qu'on interroge le service d'adresses.
const SAME_PLACE_METERS = 30
import { usePersistentState } from './storage.ts'

export interface LastPosition {
  lat: number
  lng: number
  accuracy: number
  capturedAt: number
  address: string | null
}

export interface LocationState {
  status: 'idle' | 'locating' | 'ok' | 'error'
  lat?: number
  lng?: number
  accuracy?: number
  address: string | null
  capturedAt?: number
  errorCode?: number
  /** Requête au service d'adresses en cours. */
  geocoding: boolean
  refresh: () => void
}

/**
 * Position courante relevée à l'ouverture et sur demande (pas de suivi
 * continu, pour la batterie). La dernière position est gardée pour être
 * réaffichée immédiatement au lancement suivant.
 */
export function useLocation(): LocationState {
  const [last, setLast] = usePersistentState<LastPosition | null>('last-position', null)
  const [status, setStatus] = useState<LocationState['status']>('idle')
  const [errorCode, setErrorCode] = useState<number | undefined>()
  const [geocoding, setGeocoding] = useState(false)
  const lastRef = useRef(last)
  lastRef.current = last

  const geocode = useCallback(
    async (pos: LastPosition) => {
      // Échec (hors réseau…) : on garde l'adresse encore valable, s'il y en a une.
      setGeocoding(true)
      const address = (await reverseGeocode(pos.lat, pos.lng)) ?? pos.address
      setGeocoding(false)
      // Ne pas écraser une position plus récente arrivée entre-temps.
      if (lastRef.current && lastRef.current.capturedAt !== pos.capturedAt) return
      const next = { ...pos, address }
      lastRef.current = next
      setLast(next)
    },
    [setLast],
  )

  const refresh = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('error')
      setErrorCode(2)
      return
    }
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const prev = lastRef.current
        const here = { lat: p.coords.latitude, lng: p.coords.longitude }
        const samePlace = prev !== null && distanceMeters(prev, here) < SAME_PLACE_METERS
        const pos: LastPosition = {
          ...here,
          accuracy: p.coords.accuracy,
          capturedAt: Date.now(),
          address: samePlace ? prev.address : null,
        }
        lastRef.current = pos
        setLast(pos)
        setStatus('ok')
        setErrorCode(undefined)
        void geocode(pos)
      },
      (err) => {
        setStatus('error')
        setErrorCode(err.code)
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }, [geocode, setLast])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Retour du réseau : compléter l'adresse manquante sans intervention.
  useEffect(() => {
    const onOnline = () => {
      const pos = lastRef.current
      if (pos && pos.address === null) void geocode(pos)
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [geocode])

  return {
    status,
    lat: last?.lat,
    lng: last?.lng,
    accuracy: last?.accuracy,
    address: last?.address ?? null,
    capturedAt: last?.capturedAt,
    errorCode,
    geocoding,
    refresh,
  }
}

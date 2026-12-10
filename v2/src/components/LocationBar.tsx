import { useEffect, useRef, useState } from 'react'
import { describeAgo, describeLocationError, formatCoords, LOCATION_DENIED_HELP } from '../lib/location.ts'
import { useLocation } from '../lib/useLocation.ts'
import { IconPin } from './icons.tsx'

const LONG_PRESS_MS = 500

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export default function LocationBar() {
  const loc = useLocation()
  const now = useNow(30_000)
  const [toast, setToast] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  const pressTimer = useRef<number | undefined>(undefined)
  const longPressed = useRef(false)

  const hasPosition = loc.lat !== undefined && loc.lng !== undefined
  const label = loc.address ?? (hasPosition ? formatCoords(loc.lat!, loc.lng!) : null)

  let main: string
  let sub: string
  if (label) {
    main = label
    if (loc.status === 'locating') sub = 'Actualisation de la position…'
    else if (loc.status === 'error') sub = `${describeLocationError(loc.errorCode ?? 0)} Dernière position ${describeAgo(loc.capturedAt!, now)}`
    else sub = `${describeAgo(loc.capturedAt!, now)} · toucher pour actualiser${loc.address ? '' : ' · adresse dès le retour du réseau'}`
  } else if (loc.status === 'error') {
    main = describeLocationError(loc.errorCode ?? 0)
    sub = 'Toucher pour réessayer'
  } else {
    main = 'Localisation…'
    sub = 'Recherche de la position'
  }

  async function copy() {
    if (!label) return
    try {
      await navigator.clipboard.writeText(label)
      setToast('Adresse copiée')
    } catch {
      setToast('Copie impossible')
    }
    setTimeout(() => setToast(null), 1800)
  }

  function onPointerDown() {
    longPressed.current = false
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true
      void copy()
    }, LONG_PRESS_MS)
  }

  function cancelPress() {
    window.clearTimeout(pressTimer.current)
  }

  function onClick() {
    if (longPressed.current) return
    loc.refresh()
  }

  return (
    <div className="location-wrap">
      <button
        type="button"
        className="location-bar"
        onPointerDown={onPointerDown}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
        onPointerCancel={cancelPress}
        onContextMenu={(e) => e.preventDefault()}
        onClick={onClick}
        aria-label={`Position : ${main.replace(/\.$/, '')}. Toucher pour actualiser, appui long pour copier.`}
      >
        <span className={loc.status === 'locating' ? 'location-pin pulsing' : 'location-pin'}>
          <IconPin size={18} />
        </span>
        <span className="location-text">
          <span className="location-main">{main}</span>
          <span className="location-sub">{sub}</span>
        </span>
      </button>
      {loc.status === 'error' && loc.errorCode === 1 && (
        <div className="location-help">
          <button type="button" className="link-btn" aria-expanded={help} onClick={() => setHelp(!help)}>
            Comment faire ?
          </button>
          {help && <p>{LOCATION_DENIED_HELP}</p>}
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}

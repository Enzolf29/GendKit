import { useEffect, useRef, useState } from 'react'
import { useBackClose } from '../lib/backStack.ts'
import { IconClose } from './icons.tsx'

interface Props {
  /** Appelé pour chaque cliché, avec la vidéo à capturer. */
  onCapture: (video: HTMLVideoElement) => Promise<void>
  /** Fichiers choisis par l'appareil photo du téléphone (repli). */
  onFiles: (files: FileList) => void
  onClose: () => void
}

/** Appareil photo dans l'app : plusieurs clichés à la suite sans quitter l'écran. */
export default function Camera({ onCapture, onFiles, onClose }: Props) {
  useBackClose(true, onClose)
  const video = useRef<HTMLVideoElement>(null)
  const [erreur, setErreur] = useState(false)
  const [nb, setNb] = useState(0)
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    let stream: MediaStream | undefined
    let stop = false
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false })
      .then((s) => {
        if (stop) return s.getTracks().forEach((t) => t.stop())
        stream = s
        if (video.current) video.current.srcObject = s
      })
      .catch(() => setErreur(true)) ?? setErreur(true)
    return () => {
      stop = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const declencher = async () => {
    if (!video.current?.videoWidth) return
    setFlash(true)
    setTimeout(() => setFlash(false), 120)
    await onCapture(video.current)
    setNb((n) => n + 1)
  }

  return (
    <div className="camera" role="dialog" aria-label="Appareil photo">
      <video ref={video} autoPlay playsInline muted className={flash ? 'flash' : undefined} />
      {erreur && (
        <div className="camera-erreur">
          <p>L'appareil photo intégré n'est pas disponible.</p>
          <label className="primary-btn">
            Ouvrir l'appareil photo du téléphone
            <input
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => {
                if (e.target.files?.length) onFiles(e.target.files)
                history.back()
              }}
            />
          </label>
        </div>
      )}
      <div className="camera-barre">
        <button type="button" className="icon-btn" aria-label="Fermer" onClick={() => history.back()}>
          <IconClose />
        </button>
        <button type="button" className="declencheur" aria-label="Prendre la photo" onClick={declencher} disabled={erreur} />
        <button type="button" className="camera-fini" onClick={() => history.back()}>
          {nb ? `Terminé (${nb})` : 'Terminé'}
        </button>
      </div>
    </div>
  )
}

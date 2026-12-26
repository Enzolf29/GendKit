import { useEffect, useRef, useState } from 'react'
import { useBackClose } from '../lib/backStack.ts'
import { chargerOcr, lirePlaque, type Lecture } from '../lib/ocr.ts'
import { IconClose } from './icons.tsx'

interface Props {
  onPlaque: (plaque: string) => void
  onClose: () => void
}

// Cadre de visée, en proportion de la vidéo affichée : une bande horizontale au centre.
const CADRE = { x: 0.08, y: 0.4, w: 0.84, h: 0.2 }

type Etat = { t: 'chargement' } | { t: 'pret' } | { t: 'lecture' } | { t: 'resultat'; lecture: Lecture } | { t: 'erreur'; message: string }

/** Lecture de plaque : on cadre la plaque, l'app propose ce qu'elle lit, on confirme. Rien n'est rempli sans confirmation. */
export default function LecteurPlaque({ onPlaque, onClose }: Props) {
  useBackClose(true, onClose)
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState(true)
  const [etat, setEtat] = useState<Etat>({ t: 'chargement' })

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
      .catch(() => setCamera(false)) ?? setCamera(false)
    chargerOcr().then(
      () => !stop && setEtat({ t: 'pret' }),
      () => !stop && setEtat({ t: 'erreur', message: "Le moteur de lecture n'a pas pu être chargé. La première lecture demande du réseau ; ensuite elle marche sans." }),
    )
    return () => {
      stop = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const lire = async (fn: () => Promise<Lecture>) => {
    setEtat({ t: 'lecture' })
    try {
      setEtat({ t: 'resultat', lecture: await fn() })
    } catch {
      setEtat({ t: 'erreur', message: 'La lecture a échoué. Réessaie ou tape la plaque.' })
    }
  }

  // La vidéo est affichée en « cover » : on convertit le cadre affiché en pixels de la vidéo.
  const declencher = () => {
    const v = video.current
    if (!v?.videoWidth) return
    const r = v.getBoundingClientRect()
    const s = Math.max(r.width / v.videoWidth, r.height / v.videoHeight)
    const ox = (v.videoWidth * s - r.width) / 2
    const oy = (v.videoHeight * s - r.height) / 2
    const sx = (CADRE.x * r.width + ox) / s
    const sy = (CADRE.y * r.height + oy) / s
    lire(() => lirePlaque(v, sx, sy, (CADRE.w * r.width) / s, (CADRE.h * r.height) / s))
  }

  const depuisFichier = (file: File) =>
    lire(async () => {
      const img = await createImageBitmap(file)
      return lirePlaque(img, 0, 0, img.width, img.height)
    })

  const occupe = etat.t === 'chargement' || etat.t === 'lecture'
  return (
    <div className="camera lecteur" role="dialog" aria-label="Lire la plaque">
      {camera ? (
        <div className="lecteur-vue">
          <video ref={video} autoPlay playsInline muted />
          <div className="lecteur-cadre" style={{ left: `${CADRE.x * 100}%`, top: `${CADRE.y * 100}%`, width: `${CADRE.w * 100}%`, height: `${CADRE.h * 100}%` }} />
          <p className="lecteur-aide">Cadre la plaque dans le rectangle, de près et bien droite.</p>
        </div>
      ) : (
        <div className="lecteur-vue">
          <div className="camera-erreur">
          <p>L'appareil photo intégré n'est pas disponible.</p>
          <label className="primary-btn">
            Photographier la plaque
            <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && depuisFichier(e.target.files[0])} />
          </label>
          </div>
        </div>
      )}

      <div className="lecteur-panneau" role="status">
        {etat.t === 'chargement' && <p>Préparation de la lecture… (la première fois, téléchargement d'environ 7 Mo)</p>}
        {etat.t === 'pret' && camera && <p>Touche le bouton rond pour lire la plaque.</p>}
        {etat.t === 'lecture' && <p>Lecture en cours…</p>}
        {etat.t === 'erreur' && <p>{etat.message}</p>}
        {etat.t === 'resultat' &&
          (etat.lecture.plaques.length ? (
            <>
              <p>Touche la bonne plaque :</p>
              <div className="lecteur-choix">
                {etat.lecture.plaques.map((p) => (
                  <button key={p} type="button" className="lecteur-plaque" onClick={() => { onPlaque(p); history.back() }}>
                    {p}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>Aucune plaque reconnue{etat.lecture.texte ? ` (lu : « ${etat.lecture.texte.replace(/\s+/g, ' ').slice(0, 40)} »)` : ''}. Rapproche-toi et réessaie.</p>
          ))}
      </div>

      <div className="camera-barre">
        <button type="button" className="icon-btn" aria-label="Fermer" onClick={() => history.back()}>
          <IconClose />
        </button>
        {camera ? <button type="button" className="declencheur" aria-label="Lire la plaque" onClick={declencher} disabled={occupe} /> : <span />}
        <span className="lecteur-vide" />
      </div>
    </div>
  )
}

import { useLiveQuery } from 'dexie-react-hooks'
import '../styles/pve.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Camera from '../components/Camera.tsx'
import LecteurPlaque from '../components/LecteurPlaque.tsx'
import InfractionPicker from '../components/InfractionPicker.tsx'
import { IconCamera, IconClose, IconCopy, IconPlus } from '../components/icons.tsx'
import { useBackClose } from '../lib/backStack.ts'
import { db } from '../lib/db.ts'
import { formatCoords, reverseGeocode } from '../lib/location.ts'
import { aCompleterAdresse, depuisChampDate, estReportee, formatDateHeure, formatPlaque, versChampDate } from '../lib/pve.ts'
import { ajouterPhoto, enregistrerFiche, supprimerFiche } from '../lib/pveStore.ts'
import type { ChampPve, PveFiche as Fiche, PveLieu } from '../lib/pveTypes.ts'
import type { SearchIndex } from '../lib/search.ts'
import type { NatinfEntry } from '../lib/types.ts'
import type { LocationState } from '../lib/useLocation.ts'

interface Props {
  id: number
  index: SearchIndex | null
  byNumero: Map<string, NatinfEntry>
  loc: LocationState
}

const lieuDepuis = (loc: LocationState): PveLieu | null =>
  loc.lat === undefined || loc.lng === undefined
    ? null
    : {
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        capturedAt: new Date(loc.capturedAt ?? Date.now()).toISOString(),
        ...(loc.address ? { adresse: loc.address } : {}),
      }

const texteLieu = (l: PveLieu | null) =>
  l?.adresse ?? (l?.lat !== undefined && l.lng !== undefined ? formatCoords(l.lat, l.lng) : '')

function Copier({ texte }: { texte: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      type="button"
      className="copier"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texte)
          setOk(true)
          setTimeout(() => setOk(false), 1500)
        } catch {
          /* presse-papiers indisponible */
        }
      }}
    >
      <IconCopy size={16} /> {ok ? 'Copié' : 'Copier'}
    </button>
  )
}

/** Une fiche PVE sur un seul écran, enregistrée automatiquement. */
export default function PveFiche({ id, index, byNumero, loc }: Props) {
  const [fiche, setFiche] = useState<Fiche | null>(null)
  const [plaque, setPlaque] = useState('')
  const [picker, setPicker] = useState(false)
  const [camera, setCamera] = useState(false)
  const [lecteur, setLecteur] = useState(false)
  const [agrandie, setAgrandie] = useState<string | null>(null)
  useBackClose(agrandie !== null, () => setAgrandie(null))
  const [suivreJusqua, setSuivre] = useState(0)
  const sale = useRef(false)
  const dernier = useRef<Fiche | null>(null)

  useEffect(() => {
    db.pveFiches.get(id).then((f) => {
      if (!f) return
      setFiche(f)
      setPlaque(f.plaque)
      setSuivre(Date.parse(f.createdAt) + 120_000)
    })
  }, [id])

  const maj = (change: (f: Fiche) => Fiche) =>
    setFiche((f) => {
      if (!f) return f
      sale.current = true
      return { ...change(f), updatedAt: new Date().toISOString() }
    })

  // Enregistrement automatique, 400 ms après la dernière modification, et à la fermeture.
  useEffect(() => {
    dernier.current = fiche
    if (!fiche || !sale.current) return
    const t = setTimeout(() => {
      sale.current = false
      void enregistrerFiche(fiche)
    }, 400)
    return () => clearTimeout(t)
  }, [fiche])
  useEffect(
    () => () => {
      if (sale.current && dernier.current) void enregistrerFiche(dernier.current)
    },
    [],
  )

  // Pendant 2 minutes après la création (ou « reprendre ma position »), la fiche suit la position la plus récente.
  useEffect(() => {
    if (!fiche || fiche.lieu?.manuel || loc.capturedAt === undefined) return
    if (Date.now() > suivreJusqua) return
    const avant = fiche.lieu ? Date.parse(fiche.lieu.capturedAt) : 0
    const l = lieuDepuis(loc)
    if (l && (loc.capturedAt > avant || (l.adresse && !fiche.lieu?.adresse))) maj((f) => ({ ...f, lieu: l }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.capturedAt, loc.address, fiche?.id, suivreJusqua])

  // Adresse complétée au retour du réseau.
  useEffect(() => {
    if (!fiche || !aCompleterAdresse(fiche)) return
    const { lat, lng } = fiche.lieu!
    let fini = false
    const essayer = async () => {
      const adresse = await reverseGeocode(lat!, lng!)
      if (!adresse || fini) return
      maj((f) => (f.lieu && f.lieu.lat === lat && f.lieu.lng === lng && !f.lieu.adresse ? { ...f, lieu: { ...f.lieu, adresse } } : f))
    }
    void essayer()
    window.addEventListener('online', essayer)
    return () => {
      fini = true
      window.removeEventListener('online', essayer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fiche?.lieu?.lat, fiche?.lieu?.lng, fiche?.lieu?.adresse])

  const photos = useLiveQuery(() => db.pvePhotos.where('ficheId').equals(id).toArray(), [id]) ?? []
  const [urls, setUrls] = useState<Map<number, string>>(new Map())
  useEffect(() => {
    const m = new Map(photos.map((p) => [p.id!, URL.createObjectURL(p.blob)]))
    setUrls(m)
    return () => m.forEach((u) => URL.revokeObjectURL(u))
  }, [photos])

  if (!fiche) return <p className="muted">Chargement…</p>

  const coche = (c: ChampPve) => (
    <label className="reporte">
      <input
        type="checkbox"
        checked={Boolean(fiche.reporte[c])}
        onChange={(e) => maj((f) => ({ ...f, reporte: { ...f.reporte, [c]: e.target.checked } }))}
      />
      Reporté
    </label>
  )
  const bloc = (titre: string, c: ChampPve, texte: string, contenu: ReactNode) => (
    <section className={`card pve-bloc${fiche.reporte[c] && texte ? ' fait' : ''}`}>
      <div className="pve-bloc-tete">
        <h2 className="section-title">{titre}</h2>
        {texte && (
          <div className="pve-actions">
            <Copier texte={texte} />
            {coche(c)}
          </div>
        )}
      </div>
      {contenu}
    </section>
  )

  const texteInfractions = fiche.natinfs.map((n) => `${n.numero} — ${n.qualification}`).join('\n')
  const fichiers = (files: FileList) => Array.from(files).forEach((f) => void ajouterPhoto(id, f))

  return (
    <div className="stack pve-fiche">
      {estReportee(fiche) && <p className="pve-reportee">Fiche reportée dans l'application PVE.</p>}

      {bloc(
        'Infraction',
        'infraction',
        texteInfractions,
        <>
          {fiche.natinfs.map((n) => (
            <div key={n.numero} className="pve-infraction">
              <div>
                <span className="natinf">NATINF {n.numero}</span>
                <p>{n.qualification}</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Retirer ${n.numero}`}
                onClick={() => maj((f) => ({ ...f, natinfs: f.natinfs.filter((x) => x.numero !== n.numero) }))}
              >
                <IconClose size={18} />
              </button>
            </div>
          ))}
          <button type="button" className="ajout-btn" onClick={() => setPicker(true)}>
            <IconPlus size={18} /> Ajouter une infraction
          </button>
        </>,
      )}

      {bloc(
        'Plaque',
        'plaque',
        fiche.plaque,
        <>
          <input
            className="plaque-input"
            value={plaque}
            placeholder="AB-123-CD"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-label="Plaque d'immatriculation"
            onChange={(e) => {
              const v = e.target.value.toUpperCase()
              setPlaque(v)
              maj((f) => ({ ...f, plaque: v.trim() }))
            }}
            onBlur={() => {
              const v = formatPlaque(plaque)
              setPlaque(v)
              maj((f) => ({ ...f, plaque: v }))
            }}
          />
          <button type="button" className="ajout-btn lire-plaque" onClick={() => setLecteur(true)}>
            <IconCamera size={18} /> Lire la plaque avec l'appareil photo
          </button>
        </>,
      )}

      {bloc(
        'Date et heure',
        'date',
        formatDateHeure(fiche.heure),
        <input
          type="datetime-local"
          className="pve-input"
          aria-label="Date et heure"
          value={versChampDate(fiche.heure)}
          onChange={(e) => e.target.value && maj((f) => ({ ...f, heure: depuisChampDate(e.target.value) }))}
        />,
      )}

      {bloc(
        'Lieu',
        'lieu',
        texteLieu(fiche.lieu),
        <>
          <textarea
            className="pve-input"
            rows={2}
            aria-label="Lieu"
            placeholder="Adresse du lieu"
            value={fiche.lieu?.adresse ?? ''}
            onChange={(e) =>
              maj((f) => ({ ...f, lieu: { ...(f.lieu ?? { capturedAt: new Date().toISOString() }), adresse: e.target.value || undefined, manuel: true } }))
            }
          />
          {fiche.lieu && !fiche.lieu.adresse && fiche.lieu.lat !== undefined && fiche.lieu.lng !== undefined && (
            <p className="muted small">
              GPS {formatCoords(fiche.lieu.lat, fiche.lieu.lng)} — l'adresse s'ajoutera dès le retour du réseau.
            </p>
          )}
          <button
            type="button"
            className="lien-btn"
            onClick={() => {
              loc.refresh()
              setSuivre(Date.now() + 120_000)
              const l = lieuDepuis(loc)
              if (l) maj((f) => ({ ...f, lieu: l }))
            }}
          >
            Reprendre ma position actuelle
          </button>
        </>,
      )}

      {bloc(
        'Observations',
        'observations',
        fiche.observations.trim(),
        <textarea
          className="pve-input"
          rows={4}
          aria-label="Observations"
          placeholder="Constatations, comportement, véhicule…"
          value={fiche.observations}
          onChange={(e) => maj((f) => ({ ...f, observations: e.target.value }))}
        />,
      )}

      <section className="card pve-bloc">
        <h2 className="section-title">Photos {photos.length ? `(${photos.length})` : ''}</h2>
        {photos.length > 0 && (
          <div className="vignettes">
            {photos.map((p) => (
              <div key={p.id} className="vignette">
                <button type="button" onClick={() => setAgrandie(urls.get(p.id!) ?? null)} aria-label="Agrandir la photo">
                  <img src={urls.get(p.id!)} alt="" />
                </button>
                <button
                  type="button"
                  className="vignette-suppr"
                  aria-label="Supprimer la photo"
                  onClick={() => confirm('Supprimer cette photo ?') && db.pvePhotos.delete(p.id!)}
                >
                  <IconClose size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="photo-actions">
          <button type="button" className="ajout-btn" onClick={() => setCamera(true)}>
            <IconCamera size={18} /> Prendre des photos
          </button>
          <label className="lien-btn">
            Depuis la galerie
            <input type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && fichiers(e.target.files)} />
          </label>
        </div>
      </section>

      <button
        type="button"
        className="supprimer-btn"
        onClick={async () => {
          if (!confirm('Supprimer définitivement cette fiche et ses photos ?')) return
          sale.current = false
          await supprimerFiche(id)
          history.back()
        }}
      >
        Supprimer la fiche
      </button>

      {picker && (
        <InfractionPicker
          index={index}
          byNumero={byNumero}
          onClose={() => setPicker(false)}
          onPick={(e) =>
            maj((f) =>
              f.natinfs.some((n) => n.numero === e.numero)
                ? f
                : { ...f, natinfs: [...f.natinfs, { numero: e.numero, qualification: e.qualification }] },
            )
          }
        />
      )}
      {lecteur && (
        <LecteurPlaque
          onClose={() => setLecteur(false)}
          onPlaque={(p) => {
            setPlaque(p)
            maj((f) => ({ ...f, plaque: p }))
          }}
        />
      )}
      {camera && (
        <Camera
          onClose={() => setCamera(false)}
          onCapture={(v) => ajouterPhoto(id, v)}
          onFiles={fichiers}
        />
      )}
      {agrandie && (
        <button type="button" className="photo-plein" aria-label="Fermer la photo" onClick={() => history.back()}>
          <img src={agrandie} alt="" />
        </button>
      )}
    </div>
  )
}

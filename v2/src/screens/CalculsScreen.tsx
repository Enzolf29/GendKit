import { useState } from 'react'
import InfractionCarte from '../components/InfractionCarte.tsx'
import { IconArrowRight } from '../components/icons.tsx'
import { CAS_PARTICULIERS, evaluerAlcool, SEUILS_RENFORCES } from '../lib/alcool.ts'
import { usePersistentState } from '../lib/storage.ts'
import type { NatinfEntry } from '../lib/types.ts'
import { evaluerVitesse, type Appareil } from '../lib/vitesse.ts'
import '../styles/calculs.css'

export type EnvoiPve = (natinf: { numero: string; qualification: string }, observation: string) => void

interface Props {
  byNumero: Map<string, NatinfEntry>
  onOpen: (numero: string) => void
  onPve: EnvoiPve
}

/** Saisie française : virgule ou point, vide ou invalide → null. */
function lireNombre(v: string): number | null {
  const n = Number(v.replace(',', '.').trim())
  return v.trim() && Number.isFinite(n) && n > 0 ? n : null
}
const mgL = (v: number) => `${v.toFixed(3).replace('.', ',')} mg/L`
const kmh = (v: number) => `${String(v).replace('.', ',')} km/h`

function Resultat(props: Props & { numero: string | null; observation: string; vide: string }) {
  const { numero, byNumero, onOpen, onPve, observation, vide } = props
  if (!numero) return <p className="calc-aucune">{vide}</p>
  const entry = byNumero.get(numero)
  return (
    <div className="stack">
      <InfractionCarte numero={numero} byNumero={byNumero} onOpen={onOpen} />
      {entry && (
        <button type="button" className="primary-btn calc-pve" onClick={() => onPve({ numero, qualification: entry.qualification }, observation)}>
          Envoyer vers un PVE <IconArrowRight size={20} />
        </button>
      )}
    </div>
  )
}

function Alcool(props: Props) {
  const [saisie, setSaisie] = useState('')
  const mesure = lireNombre(saisie)
  const r = mesure !== null ? evaluerAlcool(mesure) : null
  const obs = r ? `Alcoolémie mesurée ${mgL(r.mesuree)}, retenue ${mgL(r.retenue)} après marge de l'éthylomètre (${mgL(r.marge)}).` : ''
  const renforce = r !== null && r.retenue >= 0.1
  return (
    <div className="stack">
      <section className="card">
        <label className="calc-label" htmlFor="alcool-mesure">Valeur mesurée à l'éthylomètre (mg/L d'air expiré)</label>
        <input id="alcool-mesure" className="calc-input" inputMode="decimal" autoComplete="off" placeholder="0,35" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        {r && (
          <div className="calc-retenue">
            <span className="calc-retenue-valeur">{mgL(r.retenue)}</span>
            <span className="muted small">valeur retenue · {mgL(r.mesuree)} − {mgL(r.marge)}</span>
            <span className="muted small">{r.margeLibelle}</span>
          </div>
        )}
      </section>
      {r && <Resultat {...props} numero={r.natinf} observation={obs} vide="Valeur retenue sous 0,25 mg/L : pas d'infraction au seuil général. Vérifier les seuils à 0,10 mg/L ci-dessous." />}

      <h2 className="section-title">Seuils à 0,10 mg/L {renforce && <span className="calc-alerte">atteint</span>}</h2>
      <p className="muted small calc-aide">Permis probatoire, apprentissage, transport en commun, véhicule avec éthylotest anti-démarrage.</p>
      <ul className="result-list card">
        {SEUILS_RENFORCES.map((s) => (
          <Ligne key={s.id} {...props} numero={s.natinf} label={s.label} envoi={renforce ? obs : null} />
        ))}
      </ul>

      <h2 className="section-title">Cas particuliers</h2>
      <ul className="result-list card">
        {CAS_PARTICULIERS.map((c) => (
          <Ligne key={c.id} {...props} numero={c.natinf} label={c.label} envoi="" />
        ))}
      </ul>
      <p className="muted small calc-aide">
        Marge de l'éthylomètre (arrêté du 8 juillet 2003) : 0,032 mg/L sous 0,400 mg/L, 8 % de 0,400 à 2,000 mg/L, 30 % au-delà.
      </p>
    </div>
  )
}

/** Ligne de liste : infraction, avec envoi direct vers un PVE quand il a un sens. */
function Ligne(props: Props & { numero: string; label: string; envoi: string | null }) {
  const { numero, byNumero, onOpen, onPve, label, envoi } = props
  const entry = byNumero.get(numero)
  return (
    <li className="calc-ligne">
      <span className="calc-ligne-label">{label}</span>
      <InfractionCarte numero={numero} byNumero={byNumero} onOpen={onOpen} compacte />
      {entry && envoi !== null && (
        <button type="button" className="lien-btn calc-ligne-pve" onClick={() => onPve({ numero, qualification: entry.qualification }, envoi)}>
          Envoyer vers un PVE
        </button>
      )}
    </li>
  )
}

const LIMITES = [30, 50, 70, 80, 90, 110, 130]

function Vitesse(props: Props) {
  const [appareil, setAppareil] = usePersistentState<Appareil>('calc-appareil', 'fixe')
  const [limite, setLimite] = usePersistentState<string>('calc-limite', '50')
  const [saisie, setSaisie] = useState('')
  const [recidive, setRecidive] = useState(false)
  const vLimite = lireNombre(limite)
  const vRelevee = lireNombre(saisie)
  const r = vLimite !== null && vRelevee !== null ? evaluerVitesse(vRelevee, vLimite, appareil, recidive) : null
  const nomAppareil = appareil === 'fixe' ? 'cinémomètre fixe' : 'cinémomètre mobile ou embarqué'
  const obs = r
    ? `Vitesse relevée ${kmh(r.relevee)}, retenue ${kmh(r.retenue)} après marge (${nomAppareil}), limite ${kmh(r.limite)}, excès ${kmh(r.exces)}.`
    : ''
  return (
    <div className="stack">
      <section className="card">
        <div className="segmented calc-deux" role="group" aria-label="Appareil">
          <button type="button" aria-pressed={appareil === 'fixe'} onClick={() => setAppareil('fixe')}>Radar fixe</button>
          <button type="button" aria-pressed={appareil === 'mobile'} onClick={() => setAppareil('mobile')}>Mobile / embarqué</button>
        </div>
        <span className="calc-label">Vitesse maximale autorisée</span>
        <div className="calc-limites" role="group" aria-label="Vitesse maximale autorisée">
          {LIMITES.map((l) => (
            <button key={l} type="button" aria-pressed={vLimite === l} onClick={() => setLimite(String(l))}>{l}</button>
          ))}
          <input className="calc-limite-libre" inputMode="numeric" aria-label="Autre limite" value={LIMITES.includes(vLimite ?? -1) ? '' : limite} placeholder="autre" onChange={(e) => setLimite(e.target.value)} />
        </div>
        <label className="calc-label" htmlFor="vitesse-relevee">Vitesse relevée par l'appareil (km/h)</label>
        <input id="vitesse-relevee" className="calc-input" inputMode="decimal" autoComplete="off" placeholder="78" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        <label className="calc-case">
          <input type="checkbox" checked={recidive} onChange={(e) => setRecidive(e.target.checked)} />
          Récidive légale d'excès d'au moins 50 km/h
        </label>
        {r && (
          <div className="calc-retenue">
            <span className="calc-retenue-valeur">{kmh(r.retenue)}</span>
            <span className="muted small">vitesse retenue · {kmh(r.relevee)} − {kmh(r.marge)}</span>
            <span className="muted small">{r.exces > 0 ? `Excès de ${kmh(r.exces)} pour une limite de ${kmh(r.limite)}` : `Pas d'excès pour une limite de ${kmh(r.limite)}`}</span>
          </div>
        )}
      </section>
      {r && <Resultat {...props} numero={r.natinf} observation={obs} vide="Pas d'excès retenu après la marge : aucune infraction de vitesse." />}
      <p className="muted small calc-aide">
        Marges : radar fixe 5 km/h sous 100 km/h, 5 % au-delà ; radar mobile ou embarqué 10 km/h sous 100 km/h, 10 % au-delà. Marge arrondie au km/h supérieur, vitesse retenue arrondie au km/h inférieur.
      </p>
    </div>
  )
}

export default function CalculsScreen(props: Props) {
  const [mode, setMode] = usePersistentState<'alcool' | 'vitesse'>('calc-mode', 'alcool')
  return (
    <div className="stack">
      <div className="segmented calc-deux" role="group" aria-label="Calcul">
        <button type="button" aria-pressed={mode === 'alcool'} onClick={() => setMode('alcool')}>Alcool</button>
        <button type="button" aria-pressed={mode === 'vitesse'} onClick={() => setMode('vitesse')}>Vitesse</button>
      </div>
      {mode === 'alcool' ? <Alcool {...props} /> : <Vitesse {...props} />}
    </div>
  )
}

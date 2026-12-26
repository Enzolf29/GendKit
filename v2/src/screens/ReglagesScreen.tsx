import { BETA_NOTICE } from '../components/BetaNotice.tsx'
import { useState } from 'react'
import { libellesPour } from '../lib/canal.ts'
import { CANAL } from '../lib/storage.ts'
import type { ThemePref } from '../lib/theme.ts'
import { importFromV1 } from '../lib/v1Import.ts'

const CHOIX: { value: ThemePref; label: string }[] = [
  { value: 'auto', label: 'Automatique' },
  { value: 'clair', label: 'Clair' },
  { value: 'sombre', label: 'Sombre' },
]

// L'ancienne version (v1) n'existe que sur le site web : l'APK n'a rien à reprendre.
const ANCIENNE = CANAL === 'beta' ? "l'app actuelle" : "l'ancienne version"

export default function ReglagesScreen({ pref, onPref }: { pref: ThemePref; onPref: (p: ThemePref) => void }) {
  const [copie, setCopie] = useState<string | null>(null)
  const recopier = async () => {
    if (!confirm(`Remplacer les favoris et les PVE par ceux de ${ANCIENNE} ?`)) return
    try {
      const r = await importFromV1()
      setCopie(r === 'copie' ? 'Favoris et PVE recopiés.' : `Rien trouvé dans ${ANCIENNE}.`)
    } catch {
      setCopie('La copie a échoué.')
    }
  }
  return (
    <div className="stack">
      {CANAL !== 'apk' && (
        <section className="card">
          <h2 className="card-title">Données de {ANCIENNE}</h2>
          <p className="muted small">Les favoris et les PVE de {ANCIENNE} ont été copiés au premier lancement. {ANCIENNE[0].toUpperCase() + ANCIENNE.slice(1)} n'est jamais modifiée.</p>
          <button type="button" className="primary-btn" onClick={recopier}>Recopier mes favoris et PVE depuis {ANCIENNE}</button>
          {copie && <p className="small" role="status">{copie}</p>}
        </section>
      )}
      <section className="card">
        <h2 className="card-title">Apparence</h2>
        <div className="segmented" role="group" aria-label="Thème">
          {CHOIX.map((c) => (
            <button key={c.value} type="button" aria-pressed={pref === c.value} onClick={() => onPref(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
        <p className="muted small">Automatique suit le réglage clair ou sombre du téléphone.</p>
      </section>
      <section className="card">
        <h2 className="card-title">À propos</h2>
        <p>{libellesPour(CANAL).nom} — version {__APP_VERSION__}{CANAL === 'apk' ? ' (Android)' : ''}</p>
        {CANAL === 'beta' && <p className="muted small">{BETA_NOTICE}</p>}
      </section>
    </div>
  )
}

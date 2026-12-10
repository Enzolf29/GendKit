import { BETA_NOTICE } from '../components/BetaNotice.tsx'
import { useState } from 'react'
import type { ThemePref } from '../lib/theme.ts'
import { importFromV1 } from '../lib/v1Import.ts'

const CHOIX: { value: ThemePref; label: string }[] = [
  { value: 'auto', label: 'Automatique' },
  { value: 'clair', label: 'Clair' },
  { value: 'sombre', label: 'Sombre' },
]

export default function ReglagesScreen({ pref, onPref }: { pref: ThemePref; onPref: (p: ThemePref) => void }) {
  const [copie, setCopie] = useState<string | null>(null)
  const recopier = async () => {
    if (!confirm('Remplacer les favoris et les PVE de la bêta par ceux de l\'app actuelle ?')) return
    try {
      const r = await importFromV1()
      setCopie(r === 'copie' ? 'Favoris et PVE recopiés.' : 'Rien trouvé dans l\'app actuelle.')
    } catch {
      setCopie('La copie a échoué.')
    }
  }
  return (
    <div className="stack">
      <section className="card">
        <h2 className="card-title">Données de l'app actuelle</h2>
        <p className="muted small">Les favoris et les PVE de l'app actuelle ont été copiés au premier lancement. L'app actuelle n'est jamais modifiée.</p>
        <button type="button" className="primary-btn" onClick={recopier}>Recopier mes favoris et PVE depuis l'app actuelle</button>
        {copie && <p className="small" role="status">{copie}</p>}
      </section>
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
        <p>GendKit bêta — version {__APP_VERSION__}</p>
        <p className="muted small">{BETA_NOTICE}</p>
      </section>
    </div>
  )
}

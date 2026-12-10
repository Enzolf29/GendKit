import { BETA_NOTICE } from '../components/BetaNotice.tsx'
import type { ThemePref } from '../lib/theme.ts'

const CHOIX: { value: ThemePref; label: string }[] = [
  { value: 'auto', label: 'Automatique' },
  { value: 'clair', label: 'Clair' },
  { value: 'sombre', label: 'Sombre' },
]

export default function ReglagesScreen({ pref, onPref }: { pref: ThemePref; onPref: (p: ThemePref) => void }) {
  return (
    <div className="stack">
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

import { useState } from 'react'
import memosData from '../../../src/data/memos.json' with { type: 'json' }
import InfractionCarte from '../components/InfractionCarte.tsx'
import { IconArrowRight, IconCheck, IconChevron, IconClose } from '../components/icons.tsx'
import { useBackClose } from '../lib/backStack.ts'
import type { NatinfEntry } from '../lib/types.ts'
import '../styles/calculs.css'

interface Memo {
  id: string
  title: string
  subtitle: string
  icon: string
  sections: { title: string; tone: string; items: string[] }[]
  natinf: { numero: string; classe: number; infraction: string; note?: string }[]
}

const MEMOS = memosData.memos as Memo[]

interface Props {
  byNumero: Map<string, NatinfEntry>
  onOpen: (numero: string) => void
}

function Ton({ tone }: { tone: string }) {
  if (tone === 'ok') return <IconCheck size={18} />
  if (tone === 'ko') return <IconClose size={18} />
  return <IconArrowRight size={18} />
}

function Fiche({ memo, byNumero, onOpen }: Props & { memo: Memo }) {
  return (
    <div className="stack">
      <div className="memo-tete">
        <span className="memo-icone" aria-hidden="true">{memo.icon}</span>
        <div>
          <h2 className="memo-titre">{memo.title}</h2>
          <p className="muted small">{memo.subtitle}</p>
        </div>
      </div>
      {memo.sections.map((s) => (
        <section key={s.title} className={`card memo-section memo-${s.tone === 'ok' || s.tone === 'ko' ? s.tone : 'info'}`}>
          <h3 className="card-title">{s.title}</h3>
          <ul>
            {s.items.map((it) => (
              <li key={it}><Ton tone={s.tone} /><span>{it}</span></li>
            ))}
          </ul>
        </section>
      ))}
      <h3 className="section-title">Infractions</h3>
      <ul className="result-list card">
        {memo.natinf.map((n) => (
          <li key={n.numero}>
            <InfractionCarte numero={n.numero} byNumero={byNumero} onOpen={onOpen} compacte />
            {n.note && <p className="muted small memo-note">{n.note}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function MemosScreen(props: Props) {
  const [ouvert, setOuvert] = useState<string | null>(null)
  useBackClose(ouvert !== null, () => setOuvert(null))
  const memo = MEMOS.find((m) => m.id === ouvert)
  if (memo) {
    return (
      <div className="stack">
        <button type="button" className="lien-btn" onClick={() => history.back()}>← Toutes les fiches</button>
        <Fiche memo={memo} {...props} />
      </div>
    )
  }
  return (
    <ul className="result-list card">
      {MEMOS.map((m) => (
        <li key={m.id}>
          <button type="button" className="result-row" onClick={() => setOuvert(m.id)}>
            <span className="memo-icone" aria-hidden="true">{m.icon}</span>
            <span className="result-row-main">
              <span className="result-row-title">{m.title}</span>
              <span className="muted small">{m.subtitle}</span>
            </span>
            <IconChevron size={18} className="chevron" />
          </button>
        </li>
      ))}
    </ul>
  )
}

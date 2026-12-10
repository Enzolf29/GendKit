import type { ReactNode } from 'react'
import { getCourante } from '../lib/courantes.ts'
import { sanctionsFor } from '../lib/detail.ts'
import { getObservation } from '../lib/legal.ts'
import { natureShort } from '../lib/natinfData.ts'
import type { NatinfEntry } from '../lib/types.ts'

interface Props {
  entry: NatinfEntry | undefined
  numero: string
  /** Bouton favori, fourni par l'écran parent. */
  favorite?: ReactNode
}

export default function InfractionDetail({ entry, numero, favorite }: Props) {
  if (!entry) {
    return <div className="card"><p className="muted">NATINF {numero} absent de la nomenclature en vigueur.</p></div>
  }
  const courante = getCourante(entry.numero)
  const lignes = sanctionsFor(entry, courante)
  const observation = getObservation(entry.numero)

  return (
    <div className="stack detail">
      <div className="card">
        <div className="result-head">
          <span className="natinf">NATINF {entry.numero}</span>
          <span className="nature-chip">{natureShort(entry.nature)}</span>
          <span className="spacer" />
          {favorite}
        </div>
        {courante && <h2 className="detail-title">{courante.titre}</h2>}
        <p className={courante ? 'result-official' : 'detail-title'}>{entry.qualification}</p>
      </div>

      {lignes.length > 0 && (
        <section className="card">
          <h3 className="card-title">Sanctions</h3>
          <dl className="sanctions">
            {lignes.map((l) => (
              <div key={l.titre}>
                <dt>{l.titre}</dt>
                <dd>
                  {l.texte}
                  {l.source && (
                    <a className="source" href={l.source.url} target="_blank" rel="noreferrer">{l.source.label}</a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {(courante?.note || observation) && (
        <section className="card">
          <h3 className="card-title">À savoir</h3>
          {courante?.note && <p>{courante.note}</p>}
          {observation && <p>{observation}</p>}
        </section>
      )}

      <section className="card">
        <h3 className="card-title">Textes</h3>
        <dl className="sanctions">
          <div><dt>Défini par</dt><dd>{entry.definiePar || '—'}</dd></div>
          <div><dt>Réprimé par</dt><dd>{entry.reprimeePar || '—'}</dd></div>
        </dl>
      </section>
    </div>
  )
}

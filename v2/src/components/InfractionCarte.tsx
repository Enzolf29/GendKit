import { getCourante } from '../lib/courantes.ts'
import type { NatinfEntry } from '../lib/types.ts'
import { ResultCard, ResultRow } from './ResultItems.tsx'

interface Props {
  numero: string
  byNumero: Map<string, NatinfEntry>
  onOpen: (numero: string) => void
  compacte?: boolean
}

/** Carte d'une infraction connue par son numéro : intitulé officiel et repères, comme dans la recherche. */
export default function InfractionCarte({ numero, byNumero, onOpen, compacte }: Props) {
  const entry = byNumero.get(numero)
  if (!entry) return <p className="muted small">NATINF {numero}</p>
  const r = { entry, courante: getCourante(numero) }
  return compacte ? <ResultRow r={r} onOpen={onOpen} nu /> : <ResultCard r={r} onOpen={onOpen} />
}

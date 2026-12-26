import data from '../../../src/data/speed-brackets.json' with { type: 'json' }

/** Mêmes règles que l'app actuelle : le fichier de barème est partagé. */
export type Appareil = 'fixe' | 'mobile'

export interface ResultatVitesse {
  relevee: number
  marge: number
  retenue: number
  limite: number
  exces: number
  natinf: string | null
}

export function evaluerVitesse(relevee: number, limite: number, appareil: Appareil, recidive: boolean): ResultatVitesse {
  const m = data.margins[appareil]
  // Arrondi en faveur du conducteur : marge au km/h supérieur, vitesse retenue entière (troncature).
  const marge =
    relevee < m.belowThreshold.maxSpeed ? m.belowThreshold.flatKmh : Math.ceil((relevee * m.aboveThreshold.percent) / 100 - 1e-9)
  const retenue = Math.floor(relevee - marge + 1e-9)
  const diff = retenue - limite
  const exces = Math.max(0, diff)
  let natinf: string | null = null
  if (diff > 0) {
    const zone = limite <= 50 ? 'le50' : 'gt50'
    const palier = data.brackets.find(
      (b) => (b.zone === 'any' || b.zone === zone) && exces >= b.minExcess && (b.maxExcess === null || exces < b.maxExcess),
    )
    natinf = recidive && exces >= data.recidive.minExcess ? data.recidive.natinf : (palier?.natinf ?? null)
  }
  return { relevee, marge, retenue, limite, exces, natinf }
}

export const NATINF_VITESSE = [...data.brackets.map((b) => b.natinf), data.recidive.natinf]
export const SOURCE_VITESSE = data.source

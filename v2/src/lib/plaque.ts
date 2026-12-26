/** Reconnaissance d'une plaque d'immatriculation dans un texte lu par OCR. */

// En SIV, les lettres I, O et U ne sont jamais utilisées.
const LETTRE_SIV = /^[A-HJ-NP-TV-Z]$/
const VERS_LETTRE: Record<string, string> = { '0': 'D', '8': 'B', '5': 'S', '2': 'Z', '6': 'G' }
const VERS_CHIFFRE: Record<string, string> = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6', T: '7' }

function corrigerSiv(fenetre: string): string | null {
  let out = ''
  for (let i = 0; i < 7; i++) {
    const c = fenetre[i]
    if (i >= 2 && i <= 4) {
      const d = /\d/.test(c) ? c : VERS_CHIFFRE[c]
      if (!d) return null
      out += d
    } else {
      const l = LETTRE_SIV.test(c) ? c : VERS_LETTRE[c]
      if (!l || !LETTRE_SIV.test(l)) return null
      out += l
    }
  }
  return `${out.slice(0, 2)}-${out.slice(2, 5)}-${out.slice(5)}`
}

const FNI = /(?:^|[^A-Z0-9])(\d{1,4})[\s-]*([A-Z]{2,3})[\s-]*(2A|2B|97\d|\d{2})(?![A-Z0-9])/

/** Plaques candidates, dans l'ordre de lecture, sans doublon : SIV (AA-123-AA) puis, à défaut sur la ligne, ancien format. */
export function extrairePlaques(texte: string): string[] {
  const vus = new Set<string>()
  for (const brute of texte.toUpperCase().split(/\n/)) {
    const ligne = brute.replace(/[^A-Z0-9\s-]/g, ' ')
    const compact = ligne.replace(/[^A-Z0-9]/g, '')
    let siv = false
    for (let i = 0; i + 7 <= compact.length; i++) {
      const p = corrigerSiv(compact.slice(i, i + 7))
      if (p) {
        vus.add(p)
        siv = true
        i += 6
      }
    }
    if (!siv) {
      const m = FNI.exec(ligne)
      if (m) vus.add(`${m[1]}-${m[2]}-${m[3]}`)
    }
  }
  return [...vus]
}

/**
 * Variante de l'app, fixée au build par VITE_CANAL :
 * - beta : version de test, servie sous /GendKit/beta/ ;
 * - officiel : version web (iPhone, et Android sans APK), servie sous /GendKit/ ;
 * - apk : app Android (Capacitor), fichiers embarqués.
 * Ce module ne dépend que de constantes : il est aussi lu par vite.config.ts et les tests.
 */
export type Canal = 'beta' | 'officiel' | 'apk'

export function lireCanal(v: string | undefined): Canal {
  return v === 'officiel' || v === 'apk' ? v : 'beta'
}

/** La bêta garde ses clés ; la version officielle et l'APK partagent un stockage distinct (jamais celui de la v1 : `gendkit-*`, base `gendkit`). */
export function stockagePour(canal: Canal): { prefix: string; db: string } {
  return canal === 'beta' ? { prefix: 'gk2-', db: 'gendkit-beta' } : { prefix: 'gkv2-', db: 'gendkit-v2' }
}

export function libellesPour(canal: Canal): { nom: string; court: string; description: string } {
  return canal === 'beta'
    ? { nom: 'GendKit bêta', court: 'GendKit β', description: 'Version de test de GendKit.' }
    : { nom: 'GendKit', court: 'GendKit', description: 'Boîte à outils du gendarme : infractions, PVE, calculs, mémos.' }
}

/** Adresse de la version publiée et du dernier APK (vérification de mise à jour de l'APK). */
export const URL_VERSION = 'https://enzolf29.github.io/GendKit/version.json'
export const URL_APK = 'https://github.com/Enzolf29/GendKit/releases/latest/download/GendKit.apk'

/** a est-elle plus récente que b ? (x.y.z ; une préversion -beta.n est plus ancienne que la version finale) */
export function plusRecente(a: string, b: string): boolean {
  const parse = (v: string) => {
    const [num, pre] = v.split('-')
    return { n: num.split('.').map((x) => Number(x) || 0), pre }
  }
  const pa = parse(a)
  const pb = parse(b)
  for (let i = 0; i < 3; i++) {
    if ((pa.n[i] ?? 0) !== (pb.n[i] ?? 0)) return (pa.n[i] ?? 0) > (pb.n[i] ?? 0)
  }
  if (pa.pre === pb.pre) return false
  if (!pa.pre) return true
  if (!pb.pre) return false
  return pa.pre.localeCompare(pb.pre, 'en', { numeric: true }) > 0
}

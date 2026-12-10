// Génère le document de relecture des données juridiques de la bêta.
// Usage : node scripts/export-revue.mjs  →  docs/revue/2026-12-etape2-donnees-juridiques.md
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const read = (p) => JSON.parse(readFileSync(resolve(here, p), 'utf8'))
const courantes = read('../src/data/courantes.json')
const points = read('../../src/data/points-rules.json')
const natinf = read('../../public/data/natinf.json')
const nature = new Map(natinf.infractions.map((e) => [e.numero, e.nature]))
const pts = new Map(points.groups.flatMap((g) => g.natinfs.map((n) => [n, g.points])))

const THEMES = {
  vitesse: 'Vitesse', 'alcool-stup': 'Alcool et stupéfiants', 'telephone-equipements': 'Téléphone, ceinture, équipements',
  signalisation: 'Feux, stop, priorités', papiers: 'Permis, assurance, papiers', stationnement: 'Stationnement',
  'deux-roues-edpm': 'Deux-roues et trottinettes', comportements: 'Comportements dangereux', 'ordre-public': 'Ordre public',
}

const cell = (s) => String(s ?? '—').replace(/\|/g, '/').replace(/\n/g, ' ')
const amende = (a) => {
  if (!a) return 'barème de la classe (non vérifié)'
  if (a.type === 'aucune') return `pas d'amende forfaitaire — ${a.precision}`
  const m = `${a.minoree ?? '—'} / ${a.forfaitaire} / ${a.majoree} €`
  return a.type === 'AFD' ? `AFD ${m}${a.exclusions ? ` (exclusions : ${a.exclusions})` : ''}` : `AF ${m}`
}
const mesure = (m) => (m ? `${m.possible ? 'Oui' : 'Non'}${m.precision ? ` — ${m.precision}` : ''}` : 'non renseigné')
const immo = (m) => {
  if (!m) return 'non renseigné'
  if (!m.possible) return `Non${m.precision ? ` — ${m.precision}` : ''}`
  const bits = ['Oui', m.provisoire && 'provisoire possible', m.fourriere && 'fourrière possible'].filter(Boolean).join(', ')
  return `${bits}${m.precision ? ` — ${m.precision}` : ''}`
}
const src = (id) => {
  const s = courantes.sources[id]
  return s ? `[${s.label}](${s.url})` : id
}

const out = []
out.push('# GendKit bêta — relecture des données juridiques (étape 2)', '')
out.push(`Généré le ${new Date().toISOString().slice(0, 10)} à partir de \`v2/src/data/courantes.json\` (${courantes.entries.length} infractions courantes) et de \`src/data/points-rules.json\`.`)
out.push('Textes lus : éditions codes.droit.org (données Légifrance) de fin novembre / début décembre 2026. Rien n\'est publié avant ta validation.', '')
out.push('Comment relire : pour chaque ligne, vérifier l\'amende (minorée / forfaitaire / majorée), les points, la rétention et l\'immobilisation. Les décisions prises à la relecture sont listées ci-dessous.', '')

out.push('## Décisions de relecture', '')
const DECISIONS = [
  "Détecteur de radar (7557, 22909) et écran allumé (26963) : minorée non affichée ; la fiche précise que la procédure est ambiguë et qu'il faut contacter l'OPJ.",
  "Alcool contraventionnel (13322, 31060, 25434) : pas de rétention. Confirmé.",
  "Suspension : retirée des fiches. Elle relève du préfet ou du juge ; pour le gendarme, seule compte la rétention.",
  "Plafond de L224-8 : non mentionné.",
  "Conduite malgré suspension ou invalidation (5707, 22873) : pas d'immobilisation provisoire. Conservé.",
  "Casque non attaché en cyclomoteur (12932) : 0 point. Confirmé.",
  "Ivresse publique manifeste (6252) : contravention de 2e classe (art. R3353-1 du code de la santé publique), pas un délit ; pas d'amende forfaitaire.",
  "Fiche mémo EDPM de l'app actuelle : 33352 passé en 4e classe, mention « casque obligatoire pour les mineurs » supprimée (0.11.6).",
  "Mesure sans objet (ordre public, rodéos) : « non renseigné » conservé."
]
DECISIONS.forEach((q, i) => out.push(`${i + 1}. ${q}`))
out.push('')

out.push('## Points de permis', '')
out.push('Les 46 NATINF dont les points venaient du référentiel ONISR ont été recoupés un par un avec leur article réprimant en vigueur : tous concordent. Changement : 40246 à 40249 (conduite après usage manifeste de stupéfiants) ajoutés à 6 points. 5708 : aucun point. Cette correction profite aussi à l\'app actuelle (version 0.11.6).', '')

for (const [id, label] of Object.entries(THEMES)) {
  const rows = courantes.entries.filter((e) => e.theme === id).sort((a, b) => a.rang - b.rang)
  if (!rows.length) continue
  out.push(`## ${label} (${rows.length})`, '')
  out.push('| NATINF | Titre | Classe | Amende | Points | Rétention | Immobilisation |')
  out.push('|---|---|---|---|---|---|---|')
  for (const e of rows) {
    const p = pts.get(e.natinf)
    out.push(`| ${e.natinf} | ${cell(e.titre)} | ${cell((nature.get(e.natinf) ?? '').replace('Contravention de classe ', 'C'))} | ${cell(amende(e.amende))} | ${p === undefined ? '—' : p} | ${cell(mesure(e.retention))} | ${cell(immo(e.immobilisation))} |`)
  }
  out.push('')
}

out.push('## Sources', '')
for (const id of Object.keys(courantes.sources).sort()) out.push(`- \`${id}\` : ${src(id)}`)
out.push('')

const dest = resolve(here, '../../docs/revue/2026-12-etape2-donnees-juridiques.md')
mkdirSync(dirname(dest), { recursive: true })
writeFileSync(dest, out.join('\n'))
console.log(dest, courantes.entries.length)

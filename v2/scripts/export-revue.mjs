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
out.push('Comment relire : pour chaque ligne, vérifier l\'amende (minorée / forfaitaire / majorée), les points, la rétention, la suspension et l\'immobilisation. Les questions ouvertes sont regroupées à la fin.', '')

out.push('## Questions à trancher', '')
const QUESTIONS = [
  'Détecteur de radar (7557, 22909) et écran dans le champ de vision (26963) : amende forfaitaire de 5e classe à 200 € (majorée 450 €). L\'amende minorée de 150 € s\'applique-t-elle ? Le texte de renvoi (R49-8-5 CPP) est ambigu ; la bêta n\'affiche pas de minorée.',
  'Alcool contraventionnel (13322, 31060, 25434) : la bêta indique « pas de rétention » (L224-1 ne vise que le seuil délictuel). Conforme à ta pratique ?',
  'Suspension administrative de 1 an (L224-2 II) : le texte cite l\'état alcoolique, les stupéfiants et le refus, pas l\'ivresse manifeste (41, 9009, 40246, 40248). La bêta écrit « 6 mois au plus, pouvant être portés à 1 an notamment en cas d\'état alcoolique… » sans trancher pour l\'ivresse manifeste. Faut-il dire clairement 6 mois ou 1 an ?',
  'Le plafond de 1 an de L224-8 doit-il être mentionné pour l\'alcool contraventionnel ?',
  'Conduite malgré suspension (5707) et malgré invalidation (22873) : la bêta dit « immobilisation provisoire non » (L325-1-2 ne vise pas ces cas). Conforme ?',
  'Casque non attaché en cyclomoteur (12932) : 0 point d\'après le texte réprimant. Conforme ?',
  'Ivresse publique manifeste (6252) : pas d\'amende forfaitaire (R3353-1 CSP absent de la liste de R48-1 CPP). Une pratique locale existe-t-elle ?',
  'Fiche mémo EDPM de l\'app actuelle : 33352 (circulation de front) y est en 2e classe alors que la nomenclature le classe en 4e ; et « casque obligatoire pour les mineurs » est faux — R412-43-1 impose le casque seulement hors agglomération sur arrêté. À corriger lors de la refonte des mémos (étape 4).',
  'Ordre public et rodéos (40250, 40251) : quand une mesure ne s\'applique pas (rétention, immobilisation), la bêta affiche « non renseigné » plutôt que « Non ». Préfères-tu « Non » ?',
  'Les doutes détaillés des rapports de contenu (sources multiples, rétention désormais obligatoire depuis la loi 2026-798, etc.) restent valables ; ils figurent dans les notes des fiches concernées.',
]
QUESTIONS.forEach((q, i) => out.push(`${i + 1}. ${q}`))
out.push('')

out.push('## Points de permis', '')
out.push('Les 46 NATINF dont les points venaient du référentiel ONISR ont été recoupés un par un avec leur article réprimant en vigueur : tous concordent. Changement : 40246 à 40249 (conduite après usage manifeste de stupéfiants) ajoutés à 6 points. 5708 : aucun point. Cette correction profite aussi à l\'app actuelle (version 0.11.6).', '')

for (const [id, label] of Object.entries(THEMES)) {
  const rows = courantes.entries.filter((e) => e.theme === id).sort((a, b) => a.rang - b.rang)
  if (!rows.length) continue
  out.push(`## ${label} (${rows.length})`, '')
  out.push('| NATINF | Titre | Classe | Amende | Points | Rétention | Suspension | Immobilisation |')
  out.push('|---|---|---|---|---|---|---|---|')
  for (const e of rows) {
    const p = pts.get(e.natinf)
    out.push(`| ${e.natinf} | ${cell(e.titre)} | ${cell((nature.get(e.natinf) ?? '').replace('Contravention de classe ', 'C'))} | ${cell(amende(e.amende))} | ${p === undefined ? '—' : p} | ${cell(mesure(e.retention))} | ${cell(e.suspension?.texte ?? 'non renseigné')} | ${cell(immo(e.immobilisation))} |`)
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

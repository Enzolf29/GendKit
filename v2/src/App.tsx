import { useMemo, useState } from 'react'
import BetaNotice from './components/BetaNotice.tsx'
import FavoriteButton from './components/FavoriteButton.tsx'
import LocationBar from './components/LocationBar.tsx'
import TabBar from './components/TabBar.tsx'
import { IconBack, IconGear } from './components/icons.tsx'
import { useBackClose } from './lib/backStack.ts'
import { COURANTES, SYNONYMES } from './lib/courantes.ts'
import { useNatinf } from './lib/natinfData.ts'
import { parseTab, type TabId } from './lib/navigation.ts'
import { buildIndex } from './lib/search.ts'
import { usePersistentState } from './lib/storage.ts'
import { useTheme } from './lib/theme.ts'
import { useLocation } from './lib/useLocation.ts'
import CalculsScreen from './screens/CalculsScreen.tsx'
import InfractionDetail from './screens/InfractionDetail.tsx'
import InfractionsScreen from './screens/InfractionsScreen.tsx'
import MemosScreen from './screens/MemosScreen.tsx'
import PveFiche from './screens/PveFiche.tsx'
import PveScreen from './screens/PveScreen.tsx'
import ReglagesScreen from './screens/ReglagesScreen.tsx'
import { useV1Import } from './lib/v1Import.ts'
import { ficheDepuisCalcul } from './lib/pve.ts'
import { creerFiche } from './lib/pveStore.ts'
import './styles/app.css'

const TITLES: Record<TabId, string> = {
  infractions: 'Quelle infraction ?',
  pve: 'PVE',
  calculs: 'Calculs',
  memos: 'Fiches mémo',
}

export default function App() {
  const { pref, setPref } = useTheme()
  const [storedTab, setTab] = usePersistentState<string>('tab', 'infractions')
  const tab = parseTab(storedTab)
  const [reglages, setReglages] = useState(false)
  const [ouvert, setOuvert] = useState<string | null>(null)
  const natinf = useNatinf()
  const index = useMemo(
    () => (natinf.status === 'ready' ? buildIndex(natinf.entries, COURANTES, SYNONYMES) : null),
    [natinf.status, natinf.entries],
  )
  useV1Import()

  const [pveOuvert, setPveOuvert] = useState<number | null>(null)
  const loc = useLocation()

  // Le bouton retour du téléphone ferme l'écran ouvert au lieu de quitter l'app.
  useBackClose(reglages, () => setReglages(false))
  useBackClose(ouvert !== null, () => setOuvert(null))
  useBackClose(pveOuvert !== null, () => setPveOuvert(null))
  const closeOverlay = () => history.back()

  // Un résultat de calcul devient une fiche PVE déjà remplie, ouverte aussitôt.
  async function envoyerVersPve(inf: { numero: string; qualification: string }, observation: string) {
    const position =
      loc.lat !== undefined && loc.lng !== undefined
        ? { lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy ?? 0, capturedAt: loc.capturedAt ?? Date.now(), address: loc.address }
        : null
    loc.refresh()
    const id = await creerFiche(ficheDepuisCalcul(new Date(), position, inf, observation))
    setTab('pve')
    setPveOuvert(id)
  }

  const back = (titre: string) => (
    <header className="screen-header">
      <button type="button" className="icon-btn" aria-label="Retour" onClick={closeOverlay}>
        <IconBack />
      </button>
      <h1>{titre}</h1>
    </header>
  )

  if (reglages) {
    return (
      <div className="app">
        <BetaNotice />
        <LocationBar loc={loc} />
        <main className="content">
          {back('Réglages')}
          <ReglagesScreen pref={pref} onPref={setPref} />
        </main>
      </div>
    )
  }

  if (ouvert !== null) {
    const entry = natinf.byNumero.get(ouvert)
    return (
      <div className="app">
        <BetaNotice />
        <LocationBar loc={loc} />
        <main className="content">
          {back('Infraction')}
          <InfractionDetail
            numero={ouvert}
            entry={entry}
            favorite={entry && <FavoriteButton entry={entry} />}
          />
        </main>
      </div>
    )
  }

  if (pveOuvert !== null) {
    return (
      <div className="app">
        <BetaNotice />
        <LocationBar loc={loc} />
        <main className="content">
          {back('Fiche PVE')}
          <PveFiche key={pveOuvert} id={pveOuvert} index={index} byNumero={natinf.byNumero} loc={loc} />
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <BetaNotice />
      <LocationBar loc={loc} />
      <main className="content">
        <header className="screen-header">
          <h1>{TITLES[tab]}</h1>
          <button type="button" className="icon-btn" aria-label="Réglages" onClick={() => setReglages(true)}>
            <IconGear />
          </button>
        </header>
        {tab === 'calculs' ? (
          <CalculsScreen byNumero={natinf.byNumero} onOpen={setOuvert} onPve={envoyerVersPve} />
        ) : tab === 'memos' ? (
          <MemosScreen byNumero={natinf.byNumero} onOpen={setOuvert} />
        ) : tab === 'pve' ? (
          <PveScreen loc={loc} onOpen={setPveOuvert} />
        ) : (
          <InfractionsScreen
            index={index}
            byNumero={natinf.byNumero}
            status={natinf.status}
            retry={natinf.retry}
            onOpen={setOuvert}
          />
        )}
      </main>
      <TabBar active={tab} onSelect={setTab} />
    </div>
  )
}

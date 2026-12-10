import { useEffect, useState } from 'react'
import BetaNotice from './components/BetaNotice.tsx'
import LocationBar from './components/LocationBar.tsx'
import TabBar from './components/TabBar.tsx'
import { IconBack, IconGear } from './components/icons.tsx'
import { parseTab, type TabId } from './lib/navigation.ts'
import { usePersistentState } from './lib/storage.ts'
import { useTheme } from './lib/theme.ts'
import CalculsScreen from './screens/CalculsScreen.tsx'
import InfractionsScreen from './screens/InfractionsScreen.tsx'
import MemosScreen from './screens/MemosScreen.tsx'
import PveScreen from './screens/PveScreen.tsx'
import ReglagesScreen from './screens/ReglagesScreen.tsx'
import './styles/app.css'

const TITLES: Record<TabId, string> = {
  infractions: 'Quelle infraction ?',
  pve: 'PVE',
  calculs: 'Calculs',
  memos: 'Fiches mémo',
}

const SCREENS: Record<TabId, () => React.JSX.Element> = {
  infractions: InfractionsScreen,
  pve: PveScreen,
  calculs: CalculsScreen,
  memos: MemosScreen,
}

export default function App() {
  const { pref, setPref } = useTheme()
  const [storedTab, setTab] = usePersistentState<string>('tab', 'infractions')
  const tab = parseTab(storedTab)
  const [reglages, setReglages] = useState(false)

  // Le bouton retour du téléphone ferme les réglages au lieu de quitter l'app.
  useEffect(() => {
    if (!reglages) return
    history.pushState({ reglages: true }, '')
    const onPop = () => setReglages(false)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [reglages])

  const closeReglages = () => history.back()
  const Screen = SCREENS[tab]

  return (
    <div className="app">
      <BetaNotice />
      <LocationBar />
      {reglages ? (
        <main className="content">
          <header className="screen-header">
            <button type="button" className="icon-btn" aria-label="Retour" onClick={closeReglages}>
              <IconBack />
            </button>
            <h1>Réglages</h1>
          </header>
          <ReglagesScreen pref={pref} onPref={setPref} />
        </main>
      ) : (
        <>
          <main className="content">
            <header className="screen-header">
              <h1>{TITLES[tab]}</h1>
              <button type="button" className="icon-btn" aria-label="Réglages" onClick={() => setReglages(true)}>
                <IconGear />
              </button>
            </header>
            <Screen />
          </main>
          <TabBar active={tab} onSelect={setTab} />
        </>
      )}
    </div>
  )
}

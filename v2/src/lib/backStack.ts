import { useEffect, useRef } from 'react'

// Le bouton retour du téléphone ferme l'écran ouvert le plus récent (fiche, recherche, appareil photo…)
// au lieu de quitter l'app. Pour fermer depuis l'app, appeler history.back().
const stack: { current: () => void }[] = []
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => stack.pop()?.current())
}

export function useBackClose(open: boolean, onClose: () => void) {
  const ref = useRef(onClose)
  ref.current = onClose
  useEffect(() => {
    if (!open) return
    history.pushState({ gk: stack.length + 1 }, '')
    stack.push(ref)
    return () => {
      const i = stack.indexOf(ref)
      if (i !== -1) stack.splice(i, 1)
    }
  }, [open])
}

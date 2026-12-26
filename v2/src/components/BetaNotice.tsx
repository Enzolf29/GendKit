import { useEffect, useState } from 'react'
import { plusRecente, URL_APK, URL_VERSION } from '../lib/canal.ts'
import { CANAL } from '../lib/storage.ts'

export const BETA_NOTICE = 'Version de test — les données saisies ici ne seront pas conservées.'

/** APK : les mises à jour ne sont pas automatiques ; on prévient quand une version plus récente est publiée. */
function MiseAJourApk() {
  const [nouvelle, setNouvelle] = useState<string | null>(null)
  useEffect(() => {
    if (!navigator.onLine) return
    fetch(URL_VERSION, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((v: { version?: string } | null) => v?.version && plusRecente(v.version, __APP_VERSION__) && setNouvelle(v.version))
      .catch(() => {})
  }, [])
  if (!nouvelle) return null
  return (
    <a className="beta-notice maj-apk" href={URL_APK} target="_blank" rel="noreferrer">
      Nouvelle version {nouvelle} disponible — toucher pour télécharger l'APK
    </a>
  )
}

/** Bandeau du haut selon la variante : mention de test (bêta), mise à jour disponible (APK), rien (web officielle). */
export default function BetaNotice() {
  if (CANAL === 'apk') return <MiseAJourApk />
  if (CANAL !== 'beta') return null
  return (
    <div className="beta-notice" role="note">
      {BETA_NOTICE}
    </div>
  )
}

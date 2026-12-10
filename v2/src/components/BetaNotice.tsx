export const BETA_NOTICE = 'Version de test — les données saisies ici ne seront pas conservées.'

export default function BetaNotice() {
  return (
    <div className="beta-notice" role="note">
      {BETA_NOTICE}
    </div>
  )
}

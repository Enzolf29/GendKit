export default function Placeholder({ etape, contenu }: { etape: number; contenu: string }) {
  return (
    <div className="card placeholder">
      <p className="placeholder-step">Arrive à l'étape {etape}</p>
      <p>{contenu}</p>
    </div>
  )
}

export type ChampPve = 'infraction' | 'plaque' | 'date' | 'lieu' | 'observations'

export interface PveLieu {
  lat?: number
  lng?: number
  accuracy?: number
  capturedAt: string
  adresse?: string
  manuel?: boolean
}

export interface PveFiche {
  id?: number
  createdAt: string
  updatedAt: string
  heure: string
  plaque: string
  natinfs: { numero: string; qualification: string }[]
  observations: string
  lieu: PveLieu | null
  reporte: Partial<Record<ChampPve, boolean>>
  statut: 'en-cours' | 'reportee'
}

export interface PvePhoto {
  id?: number
  ficheId: number
  blob: Blob
  createdAt: string
}

export type TabId = 'infractions' | 'pve' | 'calculs' | 'memos'

export const TABS: { id: TabId; label: string }[] = [
  { id: 'infractions', label: 'Infractions' },
  { id: 'pve', label: 'PVE' },
  { id: 'calculs', label: 'Calculs' },
  { id: 'memos', label: 'Mémos' },
]

export function parseTab(value: unknown): TabId {
  return TABS.some((t) => t.id === value) ? (value as TabId) : 'infractions'
}

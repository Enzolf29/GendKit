import type { ComponentType } from 'react'
import { TABS, type TabId } from '../lib/navigation.ts'
import { IconDoc, IconGauge, IconSearch, IconSheet } from './icons.tsx'

const ICONS: Record<TabId, ComponentType<{ size?: number }>> = {
  infractions: IconSearch,
  pve: IconSheet,
  calculs: IconGauge,
  memos: IconDoc,
}

export default function TabBar({ active, onSelect }: { active: TabId; onSelect: (tab: TabId) => void }) {
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      {TABS.map(({ id, label }) => {
        const Icon = ICONS[id]
        return (
          <button
            key={id}
            type="button"
            className={id === active ? 'tab active' : 'tab'}
            aria-current={id === active ? 'page' : undefined}
            onClick={() => onSelect(id)}
          >
            <Icon />
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}

import { useEffect, useState } from 'react'
import { usePersistentState } from './storage.ts'

export type ThemePref = 'auto' | 'clair' | 'sombre'
export type Theme = 'light' | 'dark'

const THEME_COLORS: Record<Theme, string> = { light: '#F3F5F9', dark: '#0B1220' }

export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
  if (pref === 'clair') return 'light'
  if (pref === 'sombre') return 'dark'
  return systemDark ? 'dark' : 'light'
}

function systemPrefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
}

export function useTheme(): { pref: ThemePref; setPref: (p: ThemePref) => void; theme: Theme } {
  const [pref, setPref] = usePersistentState<ThemePref>('theme', 'auto')
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const theme = resolveTheme(pref, systemDark)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  }, [theme])

  return { pref, setPref, theme }
}

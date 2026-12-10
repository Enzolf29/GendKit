import { useCallback, useEffect, useMemo, useState } from 'react'
import type { NatinfEntry } from './types.ts'

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’\-–—/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function natureShort(nature: string): string {
  const m = nature.match(/^Contravention de classe (\d)$/)
  if (!m) return nature
  return m[1] === '1' ? '1re classe' : `${m[1]}e classe`
}

export async function loadNatinf(fetchFn: typeof fetch = fetch, url?: string): Promise<NatinfEntry[]> {
  const target = url ?? `${import.meta.env.BASE_URL}data/natinf.json`
  try {
    const res = await fetchFn(target)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { infractions: NatinfEntry[] }
    return data.infractions
  } catch {
    throw new Error('Nomenclature indisponible')
  }
}

export interface NatinfState {
  status: 'loading' | 'ready' | 'error'
  entries: NatinfEntry[]
  byNumero: Map<string, NatinfEntry>
  retry(): void
}

export function useNatinf(): NatinfState {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [entries, setEntries] = useState<NatinfEntry[]>([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    loadNatinf().then(
      (list) => { if (!cancelled) { setEntries(list); setStatus('ready') } },
      () => { if (!cancelled) setStatus('error') },
    )
    return () => { cancelled = true }
  }, [attempt])

  const byNumero = useMemo(() => new Map(entries.map((e) => [e.numero, e])), [entries])
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { status, entries, byNumero, retry }
}

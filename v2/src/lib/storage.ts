import { useCallback, useState } from 'react'
import { lireCanal, stockagePour } from './canal.ts'

// La bêta partage l'origine (enzolf29.github.io) avec la v1 : elle ne doit
// jamais toucher aux clés `gendkit-*` ni à la base IndexedDB `gendkit`.
export const CANAL = lireCanal(import.meta.env?.VITE_CANAL)
export const STORAGE_PREFIX = stockagePour(CANAL).prefix
export const DB_NAME = stockagePour(CANAL).db

export function storageKey(name: string): string {
  return STORAGE_PREFIX + name
}

function read<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? initial : (JSON.parse(raw) as T)
  } catch {
    return initial
  }
}

export function usePersistentState<T>(name: string, initial: T): [T, (value: T) => void] {
  const key = storageKey(name)
  const [value, setValue] = useState<T>(() => read(key, initial))
  const set = useCallback(
    (next: T) => {
      setValue(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Stockage plein ou désactivé : la valeur reste valable pour la session.
      }
    },
    [key],
  )
  return [value, set]
}

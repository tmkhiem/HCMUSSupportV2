import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { DecorationContext } from './decorationContext'
import { manifestUrl, pickTheme, readOverride } from './seasonalTheme'
import type { DecorationManifest } from './seasonalTheme'

async function fetchManifest(): Promise<DecorationManifest> {
  const res = await fetch(manifestUrl())
  if (!res.ok) throw new Error(`decorations manifest: ${res.status}`)
  return (await res.json()) as DecorationManifest
}

/**
 * Loads `public/decorations/themes.json` once and provides the theme for today. Decorations are optional: a missing
 * or broken manifest simply means no theme.
 */
export default function DecorationProvider({ children }: { children: ReactNode }) {
  const { data } = useQuery({ queryKey: ['decorations', 'manifest'], queryFn: fetchManifest, staleTime: Infinity, retry: false })
  // Read the date and the ?decor= override once per page load, not on every render.
  const [today] = useState(() => new Date())
  const [override] = useState(() => readOverride())
  const theme = pickTheme(data, today, override)
  return <DecorationContext.Provider value={theme}>{children}</DecorationContext.Provider>
}

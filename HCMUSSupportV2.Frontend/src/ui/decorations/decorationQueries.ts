import { decorationClient } from '../../api/clients'
import { manifestUrl } from './seasonalTheme'
import type { DecorationManifest } from './seasonalTheme'

async function fetchManifest(): Promise<DecorationManifest> {
  const res = await fetch(manifestUrl())
  if (!res.ok) throw new Error(`decorations manifest: ${res.status}`)
  return (await res.json()) as DecorationManifest
}

/** `public/decorations/themes.json`: the theme list and calendar. Shared by the provider and the admin page. */
export const manifestQuery = {
  queryKey: ['decorations', 'manifest'],
  queryFn: fetchManifest,
  staleTime: Infinity,
  retry: false,
} as const

/** The admin's choice (`auto`, `off` or a theme id) from `GET /api/site/decoration`. */
export const siteModeQuery = {
  queryKey: ['decorations', 'site-mode'],
  queryFn: async () => (await decorationClient.get()).mode ?? 'auto',
  staleTime: 5 * 60_000,
  retry: false,
} as const

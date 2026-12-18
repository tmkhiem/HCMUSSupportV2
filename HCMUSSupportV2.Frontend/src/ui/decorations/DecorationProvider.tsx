import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { DecorationContext } from './decorationContext'
import { manifestQuery, siteModeQuery } from './decorationQueries'
import { effectiveOverride, pickTheme, readOverride } from './seasonalTheme'

/**
 * Provides the theme to show: a `?decor=` preview for this tab first, then the admin's choice (Quản trị → Trang trí),
 * then the calendar in `public/decorations/themes.json`. Decorations are optional: a missing manifest shows nothing,
 * and a failed setting read counts as `auto`.
 */
export default function DecorationProvider({ children }: { children: ReactNode }) {
  const manifest = useQuery(manifestQuery)
  const siteMode = useQuery(siteModeQuery)
  // Read the date and the ?decor= preview once per page load, not on every render.
  const [today] = useState(() => new Date())
  const [preview] = useState(() => readOverride())
  // Wait for the admin's choice so a calendar theme never flashes before an "off" or a fixed theme.
  const theme = siteMode.isPending ? null : pickTheme(manifest.data, today, effectiveOverride(preview, siteMode.data))
  return <DecorationContext.Provider value={theme}>{children}</DecorationContext.Provider>
}

/**
 * Seasonal / ceremony decorations (Tết, Trung thu, 20/11, tốt nghiệp…). The art and its schedule live in
 * `public/decorations/` (see the README there), so the design team can replace SVGs and dates without a code change.
 */

/** The five files every theme folder provides. */
export type DecorationSlot = 'hero' | 'corner' | 'card' | 'motif-1' | 'motif-2'

export interface DecorationWindow {
  /** `MM-DD` repeats every year (and may wrap past 31/12); `YYYY-MM-DD` is a one-off date. Both ends inclusive. */
  from: string
  to: string
}

export interface DecorationTheme {
  id: string
  name: string
  window: DecorationWindow
}

export interface DecorationManifest {
  themes: DecorationTheme[]
}

/** Folder names only: a theme id ends up in a URL path. */
const THEME_ID = /^[a-z0-9-]+$/
const MONTH_DAY = /^(\d{2})-(\d{2})$/
const FULL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** True when the local calendar date `today` falls inside `window`. Malformed or mixed-format windows never match. */
export function inWindow(window: DecorationWindow, today: Date): boolean {
  const md = (today.getMonth() + 1) * 100 + today.getDate()
  const ymd = today.getFullYear() * 10000 + md

  const fullFrom = FULL_DATE.exec(window.from)
  const fullTo = FULL_DATE.exec(window.to)
  if (fullFrom && fullTo) {
    const from = Number(fullFrom[1]) * 10000 + Number(fullFrom[2]) * 100 + Number(fullFrom[3])
    const to = Number(fullTo[1]) * 10000 + Number(fullTo[2]) * 100 + Number(fullTo[3])
    return ymd >= from && ymd <= to
  }

  const mdFrom = MONTH_DAY.exec(window.from)
  const mdTo = MONTH_DAY.exec(window.to)
  if (mdFrom && mdTo) {
    const from = Number(mdFrom[1]) * 100 + Number(mdFrom[2])
    const to = Number(mdTo[1]) * 100 + Number(mdTo[2])
    // 12-20 → 01-05 wraps the new year.
    return from <= to ? md >= from && md <= to : md >= from || md <= to
  }

  return false
}

/**
 * The theme to show: `override` (`'none'` hides decorations; a theme id forces that theme), otherwise the first
 * theme whose window contains `today`. Unknown override ids fall back to the date rule.
 */
export function pickTheme(
  manifest: DecorationManifest | undefined,
  today: Date,
  override?: string | null,
): DecorationTheme | null {
  if (override === 'none') return null
  const themes = (manifest?.themes ?? []).filter((t) => THEME_ID.test(t.id) && t.window)
  if (override) {
    const forced = themes.find((t) => t.id === override)
    if (forced) return forced
  }
  return themes.find((t) => inWindow(t.window, today)) ?? null
}

/**
 * Combines the per-tab `?decor=` preview with the admin's site-wide mode into the `override` for {@link pickTheme}.
 * The preview wins; site mode `auto` (or unknown/missing) means the calendar, `off` means none.
 */
export function effectiveOverride(preview: string | null | undefined, siteMode: string | null | undefined): string | null {
  if (preview) return preview
  if (!siteMode || siteMode === 'auto') return null
  return siteMode === 'off' ? 'none' : siteMode
}

const base = () => `${import.meta.env.BASE_URL}decorations/`

export const manifestUrl = () => `${base()}themes.json?v=${__DECORATIONS_VERSION__}`

export const decorationUrl = (themeId: string, slot: DecorationSlot) =>
  `${base()}${themeId}/${slot}.svg?v=${__DECORATIONS_VERSION__}`

const OVERRIDE_KEY = 'decor'

/**
 * Preview switch for designers and admins: `?decor=tet` forces a theme, `?decor=none` hides decorations, and a bare
 * `?decor` goes back to the calendar. The choice is kept for the browser tab (sessionStorage) so it survives navigation.
 */
export function readOverride(search: string = window.location.search): string | null {
  const params = new URLSearchParams(search)
  try {
    if (params.has(OVERRIDE_KEY)) {
      const value = params.get(OVERRIDE_KEY)?.trim() ?? ''
      if (value) sessionStorage.setItem(OVERRIDE_KEY, value)
      else sessionStorage.removeItem(OVERRIDE_KEY)
      return value || null
    }
    return sessionStorage.getItem(OVERRIDE_KEY)
  } catch {
    // Storage blocked (private mode, sandboxed frame): the URL still works for this page view.
    return params.get(OVERRIDE_KEY)?.trim() || null
  }
}

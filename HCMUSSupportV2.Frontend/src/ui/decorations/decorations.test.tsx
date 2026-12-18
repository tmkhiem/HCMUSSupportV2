import SchoolOutlined from '@mui/icons-material/SchoolOutlined'
import { fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../test/render'
import PageState from '../PageState'
import StatCard from '../StatCard'
import Decoration from './Decoration'
import { DecorationContext } from './decorationContext'
import { decorationUrl, effectiveOverride, inWindow, pickTheme, readOverride } from './seasonalTheme'
import type { DecorationManifest, DecorationTheme } from './seasonalTheme'

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12)

describe('inWindow', () => {
  it('matches a yearly MM-DD window inclusively at both ends', () => {
    const w = { from: '11-10', to: '11-21' }
    expect(inWindow(w, day(2026, 11, 10))).toBe(true)
    expect(inWindow(w, day(2030, 11, 21))).toBe(true)
    expect(inWindow(w, day(2026, 11, 9))).toBe(false)
    expect(inWindow(w, day(2026, 11, 22))).toBe(false)
  })

  it('wraps a MM-DD window across the new year', () => {
    const w = { from: '12-20', to: '01-05' }
    expect(inWindow(w, day(2026, 12, 31))).toBe(true)
    expect(inWindow(w, day(2027, 1, 5))).toBe(true)
    expect(inWindow(w, day(2027, 1, 6))).toBe(false)
    expect(inWindow(w, day(2026, 12, 19))).toBe(false)
  })

  it('matches a one-off YYYY-MM-DD window only in that year', () => {
    const w = { from: '2027-01-27', to: '2027-02-20' }
    expect(inWindow(w, day(2027, 2, 6))).toBe(true)
    expect(inWindow(w, day(2028, 2, 6))).toBe(false)
  })

  it('never matches malformed or mixed windows', () => {
    expect(inWindow({ from: '11-10', to: '2026-11-21' }, day(2026, 11, 15))).toBe(false)
    expect(inWindow({ from: 'soon', to: 'later' }, day(2026, 11, 15))).toBe(false)
  })
})

const manifest: DecorationManifest = {
  themes: [
    { id: 'tet', name: 'Tết', window: { from: '2027-01-27', to: '2027-02-20' } },
    { id: 'nha-giao', name: '20/11', window: { from: '11-10', to: '11-21' } },
    { id: '../evil', name: 'bad id', window: { from: '01-01', to: '12-31' } },
  ],
}

describe('pickTheme', () => {
  it('picks the theme whose window contains today', () => {
    expect(pickTheme(manifest, day(2026, 11, 20))?.id).toBe('nha-giao')
    expect(pickTheme(manifest, day(2027, 2, 1))?.id).toBe('tet')
  })

  it('returns null outside every window and ignores ids that are not folder names', () => {
    expect(pickTheme(manifest, day(2026, 7, 1))).toBeNull()
  })

  it('honours an override: a theme id forces it, none hides, unknown falls back to the calendar', () => {
    expect(pickTheme(manifest, day(2026, 7, 1), 'tet')?.id).toBe('tet')
    expect(pickTheme(manifest, day(2026, 11, 20), 'none')).toBeNull()
    expect(pickTheme(manifest, day(2026, 11, 20), 'nope')?.id).toBe('nha-giao')
  })

  it('treats a missing manifest as no theme', () => {
    expect(pickTheme(undefined, day(2026, 11, 20))).toBeNull()
  })
})

describe('effectiveOverride', () => {
  it('lets the tab preview win, then the admin mode; auto means the calendar and off means none', () => {
    expect(effectiveOverride('tet', 'off')).toBe('tet')
    expect(effectiveOverride(null, 'off')).toBe('none')
    expect(effectiveOverride(null, 'trung-thu')).toBe('trung-thu')
    expect(effectiveOverride(null, 'auto')).toBeNull()
    expect(effectiveOverride(undefined, undefined)).toBeNull()
  })
})

describe('readOverride', () => {
  afterEach(() => sessionStorage.clear())

  it('remembers ?decor= for the tab and clears it with a bare ?decor', () => {
    expect(readOverride('?decor=tet')).toBe('tet')
    expect(readOverride('')).toBe('tet')
    expect(readOverride('?decor')).toBeNull()
    expect(readOverride('')).toBeNull()
  })
})

const tet: DecorationTheme = manifest.themes[0]

describe('Decoration', () => {
  it('renders nothing without an active theme', () => {
    const { container } = renderWithTheme(<Decoration slot="hero" />)
    expect(container.querySelector('img')).toBeNull()
  })

  it('renders the slot of the active theme as a hidden decorative image, and drops it if the file fails', () => {
    const { container } = renderWithTheme(
      <DecorationContext.Provider value={tet}>
        <Decoration slot="corner" />
      </DecorationContext.Provider>,
    )
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe(decorationUrl('tet', 'corner'))
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('aria-hidden', 'true')
    fireEvent.error(img)
    expect(container.querySelector('img')).toBeNull()
  })

  it('swaps the StatCard icon watermark for the card accent while a theme is active', () => {
    const { container } = renderWithTheme(
      <DecorationContext.Provider value={tet}>
        <StatCard icon={<SchoolOutlined />} label="Số lớp" value="12" />
      </DecorationContext.Provider>,
    )
    expect(container.querySelector('img[data-decoration="card"]')).not.toBeNull()
    // Only the header icon remains; the oversized watermark copy is gone.
    expect(container.querySelectorAll('[data-testid="SchoolOutlinedIcon"]')).toHaveLength(1)
  })

  it('adds the theme motif beside the empty-state message', () => {
    const { container, getByText } = renderWithTheme(
      <DecorationContext.Provider value={tet}>
        <PageState empty emptyMessage="Chưa có thông báo." />
      </DecorationContext.Provider>,
    )
    expect(getByText('Chưa có thông báo.')).toBeInTheDocument()
    expect(container.querySelector('img[data-decoration="motif-1"]')).not.toBeNull()
  })
})

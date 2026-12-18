import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DecorationSettingDto } from '../../api/generated-client'
import { renderWithTheme } from '../../test/render'

const api = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }))
vi.mock('../../api/clients', () => ({ decorationClient: api }))

import { Component as DecorationsPage } from './DecorationsPage'

const manifest = {
  themes: [
    { id: 'tet', name: 'Tết Nguyên Đán', window: { from: '2027-01-27', to: '2027-02-20' } },
    { id: 'nha-giao', name: 'Ngày Nhà giáo Việt Nam 20/11', window: { from: '11-10', to: '11-21' } },
  ],
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(manifest), { status: 200 })))
  api.get.mockResolvedValue(new DecorationSettingDto({ mode: 'auto' }))
})

afterEach(() => vi.unstubAllGlobals())

describe('DecorationsPage', () => {
  it('shows auto, off and every theme with its dates, the current mode selected', async () => {
    renderWithTheme(<DecorationsPage />)
    expect(await screen.findByRole('radio', { name: 'Tự động theo lịch' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Tắt' })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('radio', { name: 'Tết Nguyên Đán' })).toBeInTheDocument()
    expect(screen.getByText('Theo lịch: 27/01/2027 – 20/02/2027')).toBeInTheDocument()
    expect(screen.getByText('Theo lịch: 10/11 – 21/11')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lưu' })).toBeDisabled()
  })

  it('saves a fixed theme and then shows it as the current mode', async () => {
    api.update.mockResolvedValue(new DecorationSettingDto({ mode: 'tet' }))
    renderWithTheme(<DecorationsPage />)
    fireEvent.click(await screen.findByRole('radio', { name: 'Tết Nguyên Đán' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))

    await screen.findByText(/^Đã lưu/)
    expect(api.update.mock.calls[0][0]).toMatchObject({ mode: 'tet' })
    expect(screen.getByRole('radio', { name: 'Tết Nguyên Đán' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: 'Lưu' })).toBeDisabled()
  })

  it('shows the server error when saving fails and keeps the choice', async () => {
    api.update.mockRejectedValue(new Error('boom'))
    renderWithTheme(<DecorationsPage />)
    fireEvent.click(await screen.findByRole('radio', { name: 'Tắt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    await waitFor(() => expect(screen.getByText('Không lưu được chế độ trang trí.')).toBeInTheDocument())
    expect(screen.getByRole('radio', { name: 'Tắt' })).toHaveAttribute('aria-checked', 'true')
  })
})

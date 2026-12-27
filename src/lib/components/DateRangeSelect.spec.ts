import { fireEvent, render, screen } from '@testing-library/svelte'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as navigation from '$app/navigation'
import type { DateRange } from '$lib/helpers/dateRange'
import { profile } from '$lib/stores/profile'
import type { SupaProfile } from '$src/app'
import DateRangeSelect from './DateRangeSelect.svelte'

const last30Days: DateRange = { range: 'Last 30 Days', start: '2026-11-29', end: '2026-12-28' }
const fixed: DateRange = { range: 'Custom', start: '2026-12-20', end: '2026-12-26' }
const stayPut = { noScroll: true, keepFocus: true }

describe('DateRangeSelect', () => {
  const user = userEvent.setup()
  const goto = vi.spyOn(navigation, 'goto')
  const fetchMock = vi.fn().mockResolvedValue({})

  beforeEach(() => {
    goto.mockClear()
    fetchMock.mockClear()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    profile.clear()
    vi.unstubAllGlobals()
  })

  it('shows what the page is showing, and follows it', async () => {
    const { rerender } = render(DateRangeSelect, { dateRange: last30Days })
    expect(screen.getByRole('combobox')).toHaveValue('Last 30 Days')
    expect(screen.queryByLabelText('Start date')).not.toBeInTheDocument()

    await rerender({ dateRange: fixed })
    expect(screen.getByRole('combobox')).toHaveValue('Custom')
    expect(screen.getByLabelText('Start date')).toHaveValue('2026-12-20')
    expect(screen.getByLabelText('End date')).toHaveValue('2026-12-26')
  })

  it('puts a picked range in the address', async () => {
    render(DateRangeSelect, { dateRange: last30Days })
    await user.selectOptions(screen.getByRole('combobox'), 'Last 7 Days')
    expect(goto).toHaveBeenCalledExactlyOnceWith('?range=last-7-days', stayPut)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('waits for two dates in order before opening custom dates', async () => {
    render(DateRangeSelect, { dateRange: last30Days })
    await user.selectOptions(screen.getByRole('combobox'), 'Custom')
    await fireEvent.input(screen.getByLabelText('Start date'), { target: { value: '2026-12-20' } })
    await fireEvent.change(screen.getByLabelText('Start date'))
    await fireEvent.input(screen.getByLabelText('End date'), { target: { value: '2026-12-01' } })
    await fireEvent.change(screen.getByLabelText('End date'))
    expect(goto).not.toHaveBeenCalled()

    await fireEvent.input(screen.getByLabelText('End date'), { target: { value: '2026-12-26' } })
    await fireEvent.change(screen.getByLabelText('End date'))
    expect(goto).toHaveBeenCalledExactlyOnceWith('?start=2026-12-20&end=2026-12-26', stayPut)
  })

  it('saves a picked range for the owner, but never one that came from a link', async () => {
    profile.set({ id: 'owner' } as unknown as SupaProfile)
    const { rerender } = render(DateRangeSelect, { dateRange: last30Days })
    await rerender({ dateRange: fixed })
    expect(fetchMock).not.toHaveBeenCalled()

    await user.selectOptions(screen.getByRole('combobox'), 'Last 7 Days')
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      id: 'owner',
      range: 'Last 7 Days',
    })
  })

  it('copies a link to the actual dates and says so', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    render(DateRangeSelect, { dateRange: last30Days })
    await user.click(screen.getByRole('button', { name: 'Copy link to these dates' }))
    expect(writeText).toHaveBeenCalledWith('http://localhost/?start=2026-11-29&end=2026-12-28')
    expect(screen.getByRole('status')).toHaveTextContent('Link copied')
  })

  it('says when the link could not be copied', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    render(DateRangeSelect, { dateRange: last30Days })
    await user.click(screen.getByRole('button', { name: 'Copy link to these dates' }))
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy the link")
  })
})

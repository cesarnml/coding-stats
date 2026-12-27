import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WakaApiRange } from '$lib/constants'
import { findDateRange, getDateRange, toFixedSearch, withDateRange } from './dateRange'

const at = (search: string) => new URL(`http://localhost/${search}`)
const last30Days = { range: 'Last 30 Days', start: '2026-11-29', end: '2026-12-28' }

beforeEach(() => {
  vi.useFakeTimers()
  // Already the 29th in Bangkok, but the server counts days in UTC.
  vi.setSystemTime(new Date('2026-12-28T20:00:00Z'))
})
afterEach(() => vi.useRealTimers())

describe('findDateRange', () => {
  it.each(['?range=last-7-days', '?range=Last 7 Days', '?range=Last+7+Days'])(
    'reads %s',
    (search) => {
      expect(findDateRange(at(search))).toEqual({
        range: 'Last 7 Days',
        start: '2026-12-22',
        end: '2026-12-28',
      })
    },
  )

  it('reads fixed dates without a range, and prefers them over one', () => {
    const fixed = { range: 'Custom', start: '2026-12-20', end: '2026-12-26' }
    expect(findDateRange(at('?start=2026-12-20&end=2026-12-26'))).toEqual(fixed)
    expect(findDateRange(at('?range=today&start=2026-12-20&end=2026-12-26'))).toEqual(fixed)
  })

  it.each([
    '',
    '?range=',
    '?range=nope',
    '?range=custom',
    '?start=2026-12-20',
    '?end=2026-12-26',
    '?start=2026-12-26&end=2026-12-20',
    '?start=2026-02-30&end=2026-03-05',
    '?start=2026-12-1&end=2026-12-26',
    '?start=nope&end=nope',
  ])('finds nothing usable in "%s"', (search) => {
    expect(findDateRange(at(search))).toBeNull()
  })
})

describe('getDateRange', () => {
  it('takes the address over the saved range', () => {
    expect(getDateRange(at('?range=today'), 'Yesterday').range).toBe('Today')
  })

  it('takes the saved range when the address has none, or a bad one', () => {
    expect(getDateRange(at(''), 'Yesterday').range).toBe('Yesterday')
    expect(getDateRange(at('?range=nope'), 'Yesterday').range).toBe('Yesterday')
  })

  it('falls back to the last 30 days', () => {
    expect(getDateRange(at(''))).toEqual(last30Days)
    expect(getDateRange(at(''), 'Pick a range')).toEqual(last30Days)
  })
})

describe('links', () => {
  it('survives the round trip for every range in the dropdown', () => {
    for (const range of Object.values(WakaApiRange)) {
      const dateRange = { range, start: '2026-12-20', end: '2026-12-26' }
      expect(findDateRange(at(withDateRange('', dateRange)))?.range).toBe(range)
    }
  })

  it('writes readable addresses', () => {
    const range = WakaApiRange.Last_7_Days_From_Yesterday
    const dates = { start: '2026-12-21', end: '2026-12-27' }
    expect(withDateRange('/projects', { range, ...dates })).toBe(
      '/projects?range=last-7-days-from-yesterday',
    )
    expect(toFixedSearch(dates)).toBe('?start=2026-12-21&end=2026-12-27')
    expect(withDateRange('/projects', null)).toBe('/projects')
  })
})

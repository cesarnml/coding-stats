import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { resolveSummariesDateRange } from './resolveSummariesDateRange'
import { WakaApiRange } from '$lib/constants'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)

describe('resolveSummariesDateRange', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-03-15T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('uses custom start and end when both are provided', () => {
    const { rangeStart, rangeEnd } = resolveSummariesDateRange(
      WakaApiRange.Custom,
      '2024-01-01',
      '2024-01-31',
    )
    expect(rangeStart).toBe('2024-01-01')
    expect(rangeEnd).toBe('2024-01-31')
  })

  it('subtracts 29 days for Last 30 Days', () => {
    const { rangeStart, rangeEnd } = resolveSummariesDateRange(
      WakaApiRange.Last_30_Days,
      null,
      null,
    )
    expect(rangeStart).toBe('2024-02-15')
    expect(rangeEnd).toBe('2024-03-15')
  })

  it.each([
    ['2024-03-15T12:00:00Z', WakaApiRange.This_Month, '2024-03-01', '2024-03-15'],
    ['2024-03-15T12:00:00Z', WakaApiRange.Last_Month, '2024-02-01', '2024-02-29'],
    ['2024-03-31T23:59:00Z', WakaApiRange.Last_Month, '2024-02-01', '2024-02-29'],
    ['2024-01-01T00:00:00Z', WakaApiRange.This_Month, '2024-01-01', '2024-01-01'],
    ['2024-01-01T00:00:00Z', WakaApiRange.Last_Month, '2023-12-01', '2023-12-31'],
  ])('on %s, %s is the calendar month', (now, range, rangeStart, rangeEnd) => {
    vi.setSystemTime(new Date(now))
    expect(resolveSummariesDateRange(range, null, null)).toEqual({ rangeStart, rangeEnd })
  })

  it.each([
    ['a Monday', '2024-03-11T00:00:00Z', '2024-03-11', '2024-03-11'],
    ['a Friday', '2024-03-15T12:00:00Z', '2024-03-11', '2024-03-15'],
    ['a Sunday', '2024-03-17T23:59:00Z', '2024-03-11', '2024-03-17'],
  ])('starts This Week on Monday, on %s', (_, now, rangeStart, rangeEnd) => {
    vi.setSystemTime(new Date(now))
    expect(resolveSummariesDateRange(WakaApiRange.This_Week, null, null)).toEqual({
      rangeStart,
      rangeEnd,
    })
  })

  it('ends yesterday for Yesterday range', () => {
    const { rangeStart, rangeEnd } = resolveSummariesDateRange(WakaApiRange.Yesterday, null, null)
    expect(rangeStart).toBe('2024-03-14')
    expect(rangeEnd).toBe('2024-03-14')
  })
})

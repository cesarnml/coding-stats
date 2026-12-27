import { DefaultWakaApiRange, WakaApiRange, type ValueOf } from '$lib/constants'
import { resolveSummariesDateRange } from '$lib/helpers/resolveSummariesDateRange'
import { DateFormat } from '$lib/helpers/timeHelpers'
import dayjs from 'dayjs'

type RangeName = ValueOf<WakaApiRange>

/** What a page is showing: the name in the dropdown, and its first and last day. */
export type DateRange = { range: RangeName; start: string; end: string }

const relativeRanges = Object.values(WakaApiRange).filter((range) => range !== WakaApiRange.Custom)

const toSlug = (range: string) => range.trim().toLowerCase().replace(/\s+/g, '-')

const isDay = (value: string | null): value is string =>
  Boolean(value) && dayjs.utc(value).format(DateFormat.Query) === value

/** Accepts a slug (`last-7-days`) and the older name (`Last 7 Days`). */
const parseRelativeRange = (value: string | null | undefined): DateRange | null => {
  const range = relativeRanges.find((name) => toSlug(name) === toSlug(value ?? ''))
  if (!range) return null
  const { rangeStart, rangeEnd } = resolveSummariesDateRange(range, null, null)
  return { range, start: rangeStart, end: rangeEnd }
}

/** The range an address asks for, or null if it has none or it makes no sense. */
export const findDateRange = ({ searchParams }: URL): DateRange | null => {
  const start = searchParams.get('start')
  const end = searchParams.get('end')
  if (isDay(start) && isDay(end) && start <= end) return { range: WakaApiRange.Custom, start, end }
  return parseRelativeRange(searchParams.get('range'))
}

/** The address decides, then the owner's saved range, then the default. */
export const getDateRange = (url: URL, savedRange?: string | null): DateRange =>
  findDateRange(url) ?? parseRelativeRange(savedRange) ?? parseRelativeRange(DefaultWakaApiRange)!

export const toFixedSearch = ({ start, end }: Pick<DateRange, 'start' | 'end'>) =>
  `?${new URLSearchParams({ start, end })}`

export const toRelativeSearch = (range: string) => `?range=${toSlug(range)}`

/** Adds the range to a link, so the next page opens on the same one. */
export const withDateRange = (path: string, dateRange: DateRange | null) => {
  if (!dateRange) return path
  const isFixed = dateRange.range === WakaApiRange.Custom
  return `${path}${isFixed ? toFixedSearch(dateRange) : toRelativeSearch(dateRange.range)}`
}

export const isSingleDay = ({ start, end }: DateRange) => start === end

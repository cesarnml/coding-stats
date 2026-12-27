import { WakaApiRange, WakaToShortcutApiRange } from '$lib/constants'
import { DateFormat } from '$lib/helpers/timeHelpers'
import dayjs from 'dayjs'

export function resolveSummariesDateRange(
  range: string,
  start: string | null,
  end: string | null,
): { rangeStart: string; rangeEnd: string } {
  if (start && end) return { rangeStart: start, rangeEnd: end }

  const [first, last] = relativeDays(range)
  return { rangeStart: first.format(DateFormat.Query), rangeEnd: last.format(DateFormat.Query) }
}

function relativeDays(range: string) {
  const today = dayjs.utc()
  if (range === WakaApiRange.This_Week) {
    const daysSinceMonday = (today.day() + 6) % 7
    return [today.subtract(daysSinceMonday, 'd'), today]
  }
  if (range === WakaApiRange.This_Month) return [today.startOf('month'), today]
  if (range === WakaApiRange.Last_Month) {
    const lastMonth = today.startOf('month').subtract(1, 'month')
    return [lastMonth, lastMonth.endOf('month')]
  }

  const daysBack = WakaToShortcutApiRange[range as keyof typeof WakaToShortcutApiRange]
  const endsYesterday =
    range === WakaApiRange.Yesterday || range === WakaApiRange.Last_7_Days_From_Yesterday
  return [today.subtract(daysBack, 'd'), endsYesterday ? today.subtract(1, 'd') : today]
}

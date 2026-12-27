import { DateFormat } from '$lib/helpers/timeHelpers'
import { DAYS_IN_WEEK, summarizeWeek, type SavedDay } from '$lib/server/weeklySummary'
import { json, type RequestHandler } from '@sveltejs/kit'
import dayjs from 'dayjs'

/**
 * The seven days up to and including `end`, for the sites that write about the week.
 * Public: project names and hours only.
 */
export const GET: RequestHandler = async ({ url, locals: { supabase } }) => {
  const end = url.searchParams.get('end') ?? ''
  if (dayjs.utc(end).format(DateFormat.Query) !== end) {
    return json({ message: 'Add the last day of the week, like ?end=2026-12-26' }, { status: 400 })
  }
  const start = dayjs
    .utc(end)
    .subtract(DAYS_IN_WEEK - 1, 'd')
    .format(DateFormat.Query)

  const { data, error } = await supabase
    .from('summaries')
    .select('date, updated_at, range, projects')
    .gte('date', start)
    .lte('date', end)
  if (error) return json({ message: "Couldn't read the week" }, { status: 500 })

  return json(summarizeWeek(start, end, data as unknown as SavedDay[]))
}

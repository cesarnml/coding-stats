import { isFinal, type SavedDay } from '$lib/server/weeklySummary'
import { ApiEndpoint, WakaApiRange } from '$lib/constants'
import type { Database } from '$lib/database.types'
import type { SupaSummary } from '$src/app'
import type { SummariesResult } from '$src/types/wakatime'
import type { SupabaseClient } from '@supabase/supabase-js'

type Saved = Pick<SavedDay, 'date' | 'updated_at' | 'range'> & {
  grand_total: { total_seconds: number } | null
}

/**
 * Saves yesterday, and any of the six days before it that an earlier run missed, so one
 * skipped night doesn't leave a day short for good. Those older days are never replaced
 * by a smaller total.
 */
export async function saveRecentSummaries({
  fetch,
  supabase,
}: {
  fetch: typeof globalThis.fetch
  supabase: SupabaseClient<Database, 'public'>
}): Promise<string[]> {
  const query = new URLSearchParams({ range: WakaApiRange.Last_7_Days_From_Yesterday })
  const response = await fetch(`${ApiEndpoint.Summaries}?${query}`)
  // A refused request also arrives as a 200, only without data.
  const { data: days }: Partial<SummariesResult> = await response.json()
  if (!days?.length) throw new Error('WakaTime sent no data')

  const dates = days.map((day) => day.range.date).sort()
  const { data, error } = await supabase
    .from('summaries')
    .select('date, updated_at, range, grand_total')
    .in('date', dates)
  if (error) throw new Error(error.message)
  const saved = new Map((data as unknown as Saved[]).map((row) => [row.date, row]))

  const written: string[] = []
  for (const day of days) {
    const { date } = day.range
    const old = saved.get(date)
    if (old && date !== dates.at(-1)) {
      const shrinks = day.grand_total.total_seconds < (old.grand_total?.total_seconds ?? 0)
      if (isFinal(old) || shrinks) continue
    }

    const row = { ...day, date } as unknown as SupaSummary
    const table = supabase.from('summaries')
    const result = old ? await table.update(row).eq('date', date) : await table.insert(row)
    if (result.error) throw new Error(`${date}: ${result.error.message}`)
    written.push(date)
  }
  return written
}

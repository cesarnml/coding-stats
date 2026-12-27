import { ApiEndpoint } from '$lib/constants'
import type { DateRange } from '$lib/helpers/dateRange'

export function buildSummariesUrl(
  { start, end }: Pick<DateRange, 'start' | 'end'>,
  project?: string,
): string {
  const endpoint = project ? ApiEndpoint.SupabaseProjectSummaries : ApiEndpoint.SupabaseSummaries
  const params = new URLSearchParams({ start, end })
  if (project) params.set('project', project)
  return `${endpoint}?${params}`
}

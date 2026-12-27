import { ApiEndpoint } from '$lib/constants'
import { buildSummariesUrl } from '$lib/helpers/buildSummariesUrl'
import { getDateRange } from '$lib/helpers/dateRange'
import type { PageServerLoad } from './$types'
import type { SupabaseDuration } from './api/supabase/durations/+server'
import type { SummariesApiResponse } from './api/supabase/summaries/+server'

export const load: PageServerLoad = async ({ fetch, url, locals: { getProfile } }) => {
  const profile = await getProfile()
  const dateRange = getDateRange(url, profile?.range)

  const [summariesResponse, durationsResponse, durationsByLanguageResponse] = await Promise.all([
    fetch(buildSummariesUrl(dateRange)),
    fetch(ApiEndpoint.SupabaseDurations),
    fetch(ApiEndpoint.SupabaseDurationsByLanguage),
  ])

  const summaries = (await summariesResponse.json()) as SummariesApiResponse
  const durations = (await durationsResponse.json()) as SupabaseDuration
  const durationsByLanguage = (await durationsByLanguageResponse.json()) as SupabaseDuration

  return { dateRange, summaries, durations, durationsByLanguage }
}

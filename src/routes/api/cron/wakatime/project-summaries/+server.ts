import { WakaApiRange } from '$lib/constants'
import { saveProjectSummaries } from '$lib/server/saveProjectSummaries'
import { supabaseService as supabase } from '$lib/supabase/serviceClient'
import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ fetch }) => {
  const result = await saveProjectSummaries({ fetch, supabase, range: WakaApiRange.Yesterday })
  // An error status makes the scheduled GitHub job fail, so a missed project gets noticed.
  return json(result, { status: result.failed.length ? 502 : 200 })
}

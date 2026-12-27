import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { saveRecentSummaries } from '$lib/server/saveRecentSummaries'
import { supabaseService as supabase } from '$lib/supabase/serviceClient'

export const GET: RequestHandler = async ({ fetch }) =>
  json({ saved: await saveRecentSummaries({ fetch, supabase }) })

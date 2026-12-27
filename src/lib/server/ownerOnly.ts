import { Url } from '$lib/constants'
import { findDateRange, withDateRange } from '$lib/helpers/dateRange'
import { json, redirect, type RequestEvent } from '@sveltejs/kit'

const OWNER_PAGES = [Url.Projects, Url.Iterations]

/** API routes anyone may call. Every other API route is for the owner only. */
const PUBLIC_API_ROUTES = [
  '/api/cron',
  '/api/supabase/durations',
  '/api/supabase/durations-by-language',
  '/api/supabase/profiles', // checks its own session
  '/api/supabase/summaries',
  '/api/total-time',
  '/api/webhooks/shortcut',
  '/api/weekly-summary',
]

const isUnder = (routeId: string, base: string) =>
  routeId === base || routeId.startsWith(`${base}/`)

const isApi = (routeId: string) => isUnder(routeId, '/api')

export const isOwnerOnlyRoute = (routeId: string) =>
  isApi(routeId)
    ? !PUBLIC_API_ROUTES.some((base) => isUnder(routeId, base))
    : OWNER_PAGES.some((base) => isUnder(routeId, base))

/**
 * Runs in the server hook because a layout's check can be skipped: a client can ask for
 * a page's data without its layout. Matches on the route id, not the path, so an encoded
 * path can't slip past. The site's own calls pass: the page or cron job making them has
 * already been through here.
 */
export async function guardOwnerOnly(event: RequestEvent): Promise<Response | undefined> {
  const routeId = event.route.id
  if (!routeId || event.isSubRequest || !isOwnerOnlyRoute(routeId)) return
  if (await event.locals.getIsOwner()) return

  if (isApi(routeId)) return json({ message: 'Unauthorized' }, { status: 401 })
  // Keep the dates: a visitor who opens a project from the dashboard comes back to the same ones.
  redirect(303, withDateRange(Url.Home, findDateRange(event.url)))
}

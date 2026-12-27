import { getTotalTime } from '$lib/server/totalTime'
import { json, type RequestHandler } from '@sveltejs/kit'

/** Each project is at least one request to WakaTime, which limits how many we may send. */
const MAX_PROJECTS = 30

/** All the time counted so far, overall and for each `project` asked about. Public: hours only. */
export const GET: RequestHandler = async ({ url, fetch }) => {
  const projects = [...new Set(url.searchParams.getAll('project'))].filter(Boolean)
  if (projects.length > MAX_PROJECTS) {
    return json({ message: `Ask about ${MAX_PROJECTS} projects at most` }, { status: 400 })
  }
  return json(await getTotalTime(fetch, projects))
}

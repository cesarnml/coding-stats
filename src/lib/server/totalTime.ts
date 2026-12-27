import { WAKA_API_KEY } from '$env/static/private'
import { BaseUrl, RestResource } from '$lib/constants'
import { foldersOf } from '$lib/helpers/projectNames'

/** Null while WakaTime is still counting, or when it can't be reached. */
type Seconds = number | null

async function askWakaTime(fetch: typeof globalThis.fetch, folder?: string): Promise<Seconds> {
  const query = new URLSearchParams({ api_key: WAKA_API_KEY, ...(folder && { project: folder }) })
  try {
    const response = await fetch(`${BaseUrl.WakaTime}${RestResource.AllTime}?${query}`)
    if (folder && response.status === 404) return 0 // never worked in
    if (response.status !== 200) return null
    const { data } = await response.json()
    return data?.is_up_to_date ? Math.round(data.total_seconds) : null
  } catch {
    return null
  }
}

/** All the time WakaTime has counted: the numbers on its badges, with renamed folders added up. */
export async function getTotalTime(fetch: typeof globalThis.fetch, projects: string[]) {
  const projectTime = async (project: string) => {
    const parts = await Promise.all(foldersOf(project).map((folder) => askWakaTime(fetch, folder)))
    return parts.reduce<Seconds>((sum, n) => (sum === null || n === null ? null : sum + n), 0)
  }
  const [total_seconds, ...times] = await Promise.all([
    askWakaTime(fetch),
    ...projects.map(projectTime),
  ])
  return { total_seconds, projects: projects.map((name, i) => ({ name, seconds: times[i] })) }
}

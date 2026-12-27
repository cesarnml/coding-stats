import { ApiEndpoint } from '$lib/constants'
import type { Database } from '$lib/database.types'
import type { SupaProjectSummary } from '$src/app'
import type { SummariesResult } from '$src/types/wakatime'
import type { SupabaseClient } from '@supabase/supabase-js'

/** WakaTime refuses requests when every tracked project is asked for at once. */
const PROJECTS_AT_ONCE = 4
const ATTEMPTS = 3

type Options = {
  fetch: typeof fetch
  supabase: SupabaseClient<Database, 'public'>
  range: string
  retryDelayMs?: number
}

/**
 * Saves the day's details for every tracked project. One that keeps failing is reported
 * and doesn't stop the others.
 */
export async function saveProjectSummaries({
  fetch,
  supabase,
  range,
  retryDelayMs = 1000,
}: Options): Promise<{ saved: number; failed: string[] }> {
  const { data: projects, error } = await supabase
    .from('projects')
    .select('*')
    .eq('is_tracked', true)
  if (error) throw new Error(`Couldn't read tracked projects: ${error.message}`)

  const getSummaries = async (name: string) => {
    const query = new URLSearchParams({ range, project: name })
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      const response = await fetch(`${ApiEndpoint.Summaries}?${query}`)
      // A refused request also arrives as a 200, only without data.
      const result: Partial<SummariesResult> = await response.json()
      if (Array.isArray(result.data)) return result.data
      if (attempt < ATTEMPTS) await new Promise((r) => setTimeout(r, retryDelayMs * attempt))
    }
    throw new Error('WakaTime sent no data')
  }

  const saveProject = async ({ id, name }: { id: string; name: string | null }) => {
    const rows = (await getSummaries(name ?? '')).map((summary) => ({
      ...summary,
      date: summary.range.date,
      project_id: id,
    }))
    // Match on the date WakaTime assigned (user's WakaTime timezone), not UTC,
    // so the lookup finds the row this save would otherwise duplicate.
    const date = rows[0]?.date
    if (!date) return

    const table = () => supabase.from('project_summaries')
    const existing = await table().select('id').eq('project_id', id).eq('date', date).maybeSingle()
    if (existing.error) throw new Error(existing.error.message)

    const values = rows as unknown as SupaProjectSummary
    const { error } = existing.data
      ? await table().update(values).eq('id', existing.data.id)
      : await table().insert(values)
    if (error) throw new Error(error.message)
  }

  const queue = [...(projects ?? [])]
  const failed: string[] = []
  const work = async () => {
    for (let project = queue.shift(); project; project = queue.shift()) {
      try {
        await saveProject(project)
      } catch (error) {
        console.error('Saving project summary failed:', project.name, error)
        failed.push(project.name ?? project.id)
      }
    }
  }
  await Promise.all(Array.from({ length: PROJECTS_AT_ONCE }, work))

  return { saved: (projects?.length ?? 0) - failed.length, failed }
}

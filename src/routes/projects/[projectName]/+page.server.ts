import { ApiEndpoint } from '$lib/constants'
import { buildSummariesUrl } from '$lib/helpers/buildSummariesUrl'
import { getDateRange } from '$lib/helpers/dateRange'
import type { AliasesResult, ProjectsResult } from '$src/types/vercel'
import type { SummariesResult } from '$src/types/wakatime'
import type { PageServerLoad } from './$types'
import type { StorySearchResults } from '$lib/generated/openapi/shortcut'

export const load: PageServerLoad = async ({ fetch, params, url, locals: { getProfile } }) => {
  const profile = await getProfile()
  const dateRange = getDateRange(url, profile?.range)

  const responses = await Promise.all([
    fetch(buildSummariesUrl(dateRange, params.projectName)),
    fetch(ApiEndpoint.VercelProjects),
    fetch(`${ApiEndpoint.SearchStories}?query=has:branch moved:${dateRange.start}..*`),
  ])

  const [summaries, projects, stories] = (await Promise.all(responses.map((r) => r.json()))) as [
    SummariesResult,
    ProjectsResult,
    StorySearchResults,
  ]
  const currentProject = projects.projects?.find(
    (project) => project.link.repo === params.projectName,
  )

  const projectId = currentProject?.id ?? ''
  const projectName = currentProject?.name ?? ''

  const response = await fetch(`${ApiEndpoint.Aliases}?projectId=${projectId}`)
  const aliases = (await response.json()) as AliasesResult

  return { dateRange, summaries, projectName, stories, lazy: { aliases } }
}

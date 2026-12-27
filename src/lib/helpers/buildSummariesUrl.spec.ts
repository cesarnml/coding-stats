import { describe, it, expect } from 'vitest'
import { buildSummariesUrl } from './buildSummariesUrl'
import { ApiEndpoint } from '$lib/constants'

const dates = { start: '2024-01-01', end: '2024-01-31' }

describe('buildSummariesUrl', () => {
  it('asks for the first and last day', () => {
    expect(buildSummariesUrl(dates)).toBe(
      `${ApiEndpoint.SupabaseSummaries}?start=2024-01-01&end=2024-01-31`,
    )
  })

  it('uses the project-summaries endpoint when a project is provided', () => {
    expect(buildSummariesUrl(dates, 'codogotchi')).toBe(
      `${ApiEndpoint.SupabaseProjectSummaries}?start=2024-01-01&end=2024-01-31&project=codogotchi`,
    )
  })
})

import { describe, expect, it, vi } from 'vitest'
import { getTotalTime } from './totalTime'

vi.mock('$env/static/private', () => ({ WAKA_API_KEY: 'key' }))

/** Answers by project; the total is under ''. */
const wakaTime = (
  answers: Record<string, { status?: number; ready?: boolean; seconds?: number }>,
) =>
  vi.fn(async (input: string) => {
    const answer = answers[new URL(input).searchParams.get('project') ?? '']
    if (!answer) return new Response('{}', { status: 404 })
    const { status = 200, ready = true, seconds = 0 } = answer
    return Response.json({ data: { total_seconds: seconds, is_up_to_date: ready } }, { status })
  }) as unknown as typeof fetch

describe('getTotalTime', () => {
  it('gives the total, and adds up a renamed project', async () => {
    const fetch = wakaTime({
      '': { seconds: 100.4 },
      'atlas-bar': { seconds: 5 },
      'usage-bar': { seconds: 7 },
    })
    expect(await getTotalTime(fetch, ['atlas-bar', 'never-opened'])).toEqual({
      total_seconds: 100,
      projects: [
        { name: 'atlas-bar', seconds: 12 },
        { name: 'never-opened', seconds: 0 },
      ],
    })
  })

  it('says null rather than a number that is still being counted', async () => {
    const fetch = wakaTime({
      '': { status: 202, ready: false, seconds: 90 },
      'atlas-bar': { seconds: 5 },
      'usage-bar': { status: 500 },
    })
    expect(await getTotalTime(fetch, ['atlas-bar'])).toEqual({
      total_seconds: null,
      projects: [{ name: 'atlas-bar', seconds: null }],
    })
  })
})

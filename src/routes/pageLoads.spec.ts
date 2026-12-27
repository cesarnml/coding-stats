import { beforeEach, describe, expect, it, vi } from 'vitest'
import { load as loadDashboard } from './+page.server'
import { load as loadProject } from './projects/[projectName]/+page.server'

const fetchMock = vi.fn()
const pages = [
  { name: 'the dashboard', load: loadDashboard },
  { name: 'a project page', load: loadProject },
]

/** Runs a page's load and returns the first and last day it asked the summaries API for. */
const askedDates = async (load: (typeof pages)[number]['load'], search: string, saved?: string) => {
  const result = await load({
    fetch: fetchMock,
    url: new URL(`http://localhost/${search}`),
    params: { projectName: 'pet' },
    locals: { getProfile: async () => (saved ? { range: saved } : null) },
  } as never)
  const { searchParams } = new URL(fetchMock.mock.calls[0]![0], 'http://localhost')
  const asked = { start: searchParams.get('start'), end: searchParams.get('end') }
  expect((result as { dateRange: object }).dateRange).toMatchObject(asked)
  return asked
}

describe.each(pages)('the dates on $name', ({ load }) => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-28T12:00:00Z'), toFake: ['Date'] })
    fetchMock.mockReset().mockImplementation(async () => ({ json: async () => ({}) }))
    return () => vi.useRealTimers()
  })

  it("come from the address before the owner's saved range", async () => {
    expect(await askedDates(load, '?start=2026-12-20&end=2026-12-26', 'Today')).toEqual({
      start: '2026-12-20',
      end: '2026-12-26',
    })
  })

  it('come from the saved range when the address has none', async () => {
    expect(await askedDates(load, '', 'Yesterday')).toEqual({
      start: '2026-12-27',
      end: '2026-12-27',
    })
  })

  it('are the last 30 days otherwise', async () => {
    expect(await askedDates(load, '?range=nope')).toEqual({
      start: '2026-11-29',
      end: '2026-12-28',
    })
  })
})

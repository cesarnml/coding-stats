import { describe, expect, it } from 'vitest'
import { summarizeWeek, type SavedDay } from './weeklySummary'

const day = (n: number, projects: Record<string, number>, savedAt?: string) =>
  ({
    date: `2026-12-${n}`,
    updated_at: savedAt ?? `2026-12-${n + 1}T07:00:00+00:00`,
    range: { end: `2026-12-${n}T16:59:59Z` },
    projects: Object.entries(projects).map(([name, total_seconds]) => ({ name, total_seconds })),
  }) as unknown as SavedDay

const week = [20, 21, 22, 23, 24, 25, 26].map((n) => day(n, { speakit: 100.4, rev1: 10 }))
const summarize = (days: SavedDay[]) => summarizeWeek('2026-12-20', '2026-12-26', days)

describe('summarizeWeek', () => {
  it('adds up the week by project, longest first', () => {
    expect(summarize(week)).toEqual({
      start: '2026-12-20',
      end: '2026-12-26',
      final: true,
      total_seconds: 773,
      projects: [
        { name: 'speakit', seconds: 703 },
        { name: 'Odds and ends', seconds: 70 },
      ],
    })
  })

  it('is not final while a day is missing', () => {
    expect(summarize(week.slice(1)).final).toBe(false)
  })

  it('is not final when a day was last saved before it was over', () => {
    const early = day(26, { speakit: 5 }, '2026-12-26T15:17:20+00:00')
    expect(summarize([...week.slice(0, 6), early]).final).toBe(false)
  })
})

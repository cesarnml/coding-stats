import { describe, expect, it, vi } from 'vitest'
import { saveRecentSummaries } from './saveRecentSummaries'

const range = (n: number) => ({ date: `2026-12-${n}`, end: `2026-12-${n}T16:59:59Z` })
const fromWaka = (n: number, total_seconds: number) => ({
  range: range(n),
  grand_total: { total_seconds },
})
const savedRow = (n: number, total_seconds: number, updated_at: string) => ({
  date: `2026-12-${n}`,
  updated_at,
  range: range(n),
  grand_total: { total_seconds },
})

const run = async (days: unknown, rows: unknown[] = []) => {
  const update = vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) }))
  const insert = vi.fn().mockResolvedValue({ error: null })
  const select = () => ({ in: vi.fn().mockResolvedValue({ data: rows, error: null }) })
  const supabase = { from: () => ({ select, update, insert }) }
  const fetch = vi.fn().mockResolvedValue({ json: async () => ({ data: days }) })
  const written = await saveRecentSummaries({ fetch, supabase } as never)
  return { written, update, insert }
}

describe('saveRecentSummaries', () => {
  it('always saves yesterday, and leaves finished days alone', async () => {
    const { written } = await run(
      [fromWaka(25, 90), fromWaka(26, 50)],
      [
        savedRow(25, 80, '2026-12-26T07:00:00+00:00'),
        savedRow(26, 60, '2026-12-27T07:00:00+00:00'),
      ],
    )
    expect(written).toEqual(['2026-12-26'])
  })

  it('repairs a day last saved before it was over, and adds a missing one', async () => {
    const { written, update, insert } = await run(
      [fromWaka(24, 10), fromWaka(25, 90), fromWaka(26, 50)],
      [savedRow(25, 80, '2026-12-25T15:00:00+00:00')],
    )
    expect(written).toEqual(['2026-12-24', '2026-12-25', '2026-12-26'])
    expect(update).toHaveBeenCalledTimes(1)
    expect(insert).toHaveBeenCalledTimes(2)
  })

  it('never swaps an older day for a smaller one', async () => {
    const { written } = await run(
      [fromWaka(25, 0), fromWaka(26, 50)],
      [savedRow(25, 80, '2026-12-25T15:00:00+00:00')],
    )
    expect(written).toEqual(['2026-12-26'])
  })

  it('fails loudly when WakaTime sends nothing', async () => {
    await expect(run(undefined)).rejects.toThrow('WakaTime sent no data')
  })
})

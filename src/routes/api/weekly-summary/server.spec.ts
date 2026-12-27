import type { RequestEvent } from '@sveltejs/kit'
import { describe, expect, it, vi } from 'vitest'
import { GET } from './+server'

const call = (query: string, result: object = { data: [], error: null }) => {
  const lte = vi.fn().mockResolvedValue(result)
  const gte = vi.fn(() => ({ lte }))
  const supabase = { from: () => ({ select: () => ({ gte }) }) }
  const url = new URL(`http://localhost/api/weekly-summary${query}`)
  return {
    gte,
    lte,
    response: GET({ url, locals: { supabase } } as unknown as RequestEvent & never),
  }
}

describe('GET /api/weekly-summary', () => {
  it('covers the seven days up to the end date', async () => {
    const { gte, lte, response } = call('?end=2027-01-02')
    expect(await (await response).json()).toMatchObject({ start: '2026-12-27', end: '2027-01-02' })
    expect(gte).toHaveBeenCalledWith('date', '2026-12-27')
    expect(lte).toHaveBeenCalledWith('date', '2027-01-02')
  })

  it.each(['', '?end=yesterday', '?end=2026-02-31'])('refuses "%s"', async (query) => {
    expect((await call(query).response).status).toBe(400)
  })

  it('says so when the week cannot be read', async () => {
    const { response } = call('?end=2027-01-02', { data: null, error: { message: 'down' } })
    expect((await response).status).toBe(500)
  })
})

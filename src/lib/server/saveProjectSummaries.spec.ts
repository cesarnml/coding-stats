import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { WakaApiRange } from '$lib/constants'
import type { Database } from '$lib/database.types'
import { saveProjectSummaries } from './saveProjectSummaries'

const DATE = '2026-12-27'

const setup = (names: string[], existing: Record<string, string> = {}) => {
  const saved: Record<string, unknown>[] = []
  const save = (kind: string) => (rows: Record<string, unknown>[]) => {
    saved.push({ kind, project_id: rows[0].project_id, date: rows[0].date })
    const result = Promise.resolve({ error: null })
    return Object.assign(result, { eq: () => result })
  }
  const supabase = {
    from: (table: string) =>
      table === 'projects'
        ? {
            select: () => ({
              eq: async () => ({ data: names.map((name) => ({ id: `id-${name}`, name })) }),
            }),
          }
        : {
            select: () => ({
              eq: (_: string, id: string) => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: existing[id] ? { id: existing[id] } : null }),
                }),
              }),
            }),
            insert: save('insert'),
            update: save('update'),
          },
  } as unknown as SupabaseClient<Database, 'public'>
  return { supabase, saved }
}

const ok = () => new Response(JSON.stringify({ data: [{ range: { date: DATE } }] }))
const refused = () => new Response(JSON.stringify({ error: 'Too many requests' }))
const options = { range: WakaApiRange.Today, retryDelayMs: 0 }

describe('saveProjectSummaries', () => {
  it('adds new days and updates days it already has', async () => {
    const { supabase, saved } = setup(['a', 'b'], { 'id-b': 'row-b' })
    const result = await saveProjectSummaries({ ...options, fetch: async () => ok(), supabase })
    expect(result).toEqual({ saved: 2, failed: [] })
    expect(saved).toEqual([
      { kind: 'insert', project_id: 'id-a', date: DATE },
      { kind: 'update', project_id: 'id-b', date: DATE },
    ])
  })

  it('never asks WakaTime for more than four projects at once', async () => {
    let active = 0
    let most = 0
    const fetch = async () => {
      most = Math.max(most, ++active)
      await new Promise((resolve) => setTimeout(resolve, 2))
      active--
      return ok()
    }
    const { supabase, saved } = setup(Array.from({ length: 11 }, (_, i) => `p${i}`))
    await saveProjectSummaries({ ...options, fetch, supabase })
    expect(most).toBe(4)
    expect(saved).toHaveLength(11)
  })

  it('tries again when WakaTime refuses', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(refused()).mockResolvedValueOnce(ok())
    const { supabase } = setup(['a'])
    expect(await saveProjectSummaries({ ...options, fetch, supabase })).toEqual({
      saved: 1,
      failed: [],
    })
  })

  it('saves the others when one project keeps failing, and names it', async () => {
    const fetch = async (url: unknown) => (String(url).includes('project=bad') ? refused() : ok())
    const { supabase, saved } = setup(['a', 'bad', 'c'])
    expect(await saveProjectSummaries({ ...options, fetch, supabase })).toEqual({
      saved: 2,
      failed: ['bad'],
    })
    expect(saved).toHaveLength(2)
  })
})

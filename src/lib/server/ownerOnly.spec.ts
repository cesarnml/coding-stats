import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { RequestEvent } from '@sveltejs/kit'
import { describe, expect, it, vi } from 'vitest'
import { guardOwnerOnly, isOwnerOnlyRoute } from './ownerOnly'

const routesDir = join(process.cwd(), 'src/routes')
const routeIds = [
  ...new Set(
    readdirSync(routesDir, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\+(server\.ts|page\.svelte)$/.test(file))
      .map((file) => `/${file.replace(/\/?\+[^/]+$/, '')}`),
  ),
]

const eventFor = (id: string | null, { isOwner = false, isSubRequest = false, search = '' } = {}) =>
  ({
    route: { id },
    url: new URL(`http://localhost/${search}`),
    isSubRequest,
    locals: { getIsOwner: vi.fn().mockResolvedValue(isOwner) },
  }) as unknown as RequestEvent

describe('isOwnerOnlyRoute', () => {
  it('leaves exactly these routes open, and locks any route added later', () => {
    expect(routeIds.filter((id) => !isOwnerOnlyRoute(id)).sort()).toEqual([
      '/',
      '/account',
      '/api/cron/wakatime/durations',
      '/api/cron/wakatime/durations-by-language',
      '/api/cron/wakatime/durations-by-language/today',
      '/api/cron/wakatime/durations/today',
      '/api/cron/wakatime/project-summaries',
      '/api/cron/wakatime/project-summaries/today',
      '/api/cron/wakatime/summaries',
      '/api/cron/wakatime/summaries/today',
      '/api/supabase/durations',
      '/api/supabase/durations-by-language',
      '/api/supabase/profiles',
      '/api/supabase/summaries',
      '/api/total-time',
      '/api/webhooks/shortcut',
      '/api/weekly-summary',
      '/login',
      '/login-redirect',
    ])
  })
})

describe('guardOwnerOnly', () => {
  it('answers 401 on a locked API route for anyone but the owner', async () => {
    const response = await guardOwnerOnly(eventFor('/api/wakatime/current/summaries'))
    expect(response?.status).toBe(401)
  })

  it.each(['/projects', '/projects/[projectName]', '/iterations'])(
    'sends anyone but the owner home from %s',
    async (id) => {
      await expect(guardOwnerOnly(eventFor(id))).rejects.toMatchObject({
        status: 303,
        location: '/',
      })
    },
  )

  it('keeps the dates when it sends a visitor home', async () => {
    const event = eventFor('/projects/[projectName]', {
      search: '?start=2026-12-20&end=2026-12-26',
    })
    await expect(guardOwnerOnly(event)).rejects.toMatchObject({
      location: '/?start=2026-12-20&end=2026-12-26',
    })
  })

  it('lets the owner through', async () => {
    expect(
      await guardOwnerOnly(eventFor('/projects/[projectName]', { isOwner: true })),
    ).toBeUndefined()
    expect(
      await guardOwnerOnly(eventFor('/api/vercel/projects', { isOwner: true })),
    ).toBeUndefined()
  })

  it("lets the site's own calls through, which the cron jobs depend on", async () => {
    const event = eventFor('/api/wakatime/current/summaries', { isSubRequest: true })
    expect(await guardOwnerOnly(event)).toBeUndefined()
  })

  it('does not look up the owner on public routes', async () => {
    const event = eventFor('/')
    expect(await guardOwnerOnly(event)).toBeUndefined()
    expect(event.locals.getIsOwner).not.toHaveBeenCalled()
  })
})

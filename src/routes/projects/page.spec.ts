import { render, screen } from '@testing-library/svelte'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { project } from '$lib/stores/project'
import Projects from './+page.svelte'
import type { PageData } from './$types'

const renderPage = (single: () => Promise<unknown>) => {
  const supabase = { from: () => ({ upsert: () => ({ select: () => ({ single }) }) }) }
  render(Projects, {
    data: { supabase, q: '', wakaProjects: { data: [{ name: 'pet' }] } } as unknown as PageData,
  })
}

describe('Projects', () => {
  beforeEach(() => project.set([]))

  it('shows Tracking once a project is saved', async () => {
    renderPage(async () => ({ data: { name: 'pet', is_tracked: true }, error: null }))
    await userEvent.click(screen.getByRole('button', { name: 'Track' }))
    expect(await screen.findByRole('button', { name: 'Tracking' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says so when a project could not be saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderPage(async () => ({ data: null, error: { message: 'denied' } }))
    await userEvent.click(screen.getByRole('button', { name: 'Track' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('pet')
    expect(screen.getByRole('button', { name: 'Track' })).toBeInTheDocument()
  })
})

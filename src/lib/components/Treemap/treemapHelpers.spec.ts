import type { SummariesResult } from '$src/types/wakatime'
import { describe, expect, it } from 'vitest'
import { createProjectFileToTimeDict, createTreemapData } from './treemapHelpers'

const HOUR = 3600
const summariesWith = (...entities: { name: string; type: string; hours: number }[]) =>
  ({
    data: [
      {
        entities: entities.map(({ name, type, hours }) => ({
          name,
          type,
          total_seconds: hours * HOUR,
        })),
      },
    ],
  }) as unknown as SummariesResult

describe('createProjectFileToTimeDict', () => {
  it('keys project files by their path inside the project', () => {
    const summaries = summariesWith(
      { name: '/Users/me/code/pet/src/app.ts', type: 'file', hours: 1 },
      { name: '/Users/other/pet/src/app.ts', type: 'file', hours: 2 },
    )
    expect(createProjectFileToTimeDict(summaries, 'pet')).toEqual({ 'src/app.ts': 3 })
  })

  it('keeps the whole path when the project name appears in it twice', () => {
    const summaries = summariesWith({ name: '/code/pet/apps/pet/main.ts', type: 'file', hours: 1 })
    expect(createProjectFileToTimeDict(summaries, 'pet')).toEqual({ 'apps/pet/main.ts': 1 })
  })

  it('does not take a folder that only ends in the project name for the project', () => {
    const summaries = summariesWith({ name: '/code/my-pet/main.ts', type: 'file', hours: 1 })
    expect(createProjectFileToTimeDict(summaries, 'pet')).toEqual({ 'Other files/main.ts': 1 })
  })

  it('groups agent sessions, app windows and outside files instead of "undefined"', () => {
    const dict = createProjectFileToTimeDict(
      summariesWith(
        { name: 'Claude c1c52cc2-4aa7-4376-bda0-cfca3eee5110', type: 'app', hours: 1 },
        { name: 'Claude', type: 'app', hours: 1 },
        { name: 'Codex rollout-2026-12-20T10-15-53-01a29172', type: 'app', hours: 1 },
        { name: 'Testing latest fixes', type: 'app', hours: 1 },
        { name: '/Users/me/code/pet', type: 'app', hours: 1 },
        { name: '/Users/me/.claude/memory/note.md', type: 'file', hours: 1 },
      ),
      'pet',
    )
    expect(dict).toEqual({
      'Agents and apps/Claude sessions': 2,
      'Agents and apps/Codex sessions': 1,
      'Agents and apps/Testing latest fixes': 1,
      'Agents and apps/∕Users∕me∕code∕pet': 1,
      'Other files/note.md': 1,
    })
    expect(createTreemapData(dict).map(({ name, value }) => [name, value])).toEqual([
      ['Agents and apps', 5],
      ['Other files', 1],
    ])
  })
})

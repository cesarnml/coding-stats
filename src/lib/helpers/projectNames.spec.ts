import { describe, expect, it } from 'vitest'
import { mergeProjects, renameProjects, toProjectName, UNSORTED_PROJECT } from './projectNames'

describe('toProjectName', () => {
  it.each([
    ['khun-speak', 'khun-speak-app'],
    ['subtitler-app', 'subtitler'],
    ['usage-bar', 'atlas-bar'],
    ['standup-job', 'daily-brief'],
  ])('files %s under %s', (from, to) => expect(toProjectName(from)).toBe(to))

  it.each([
    'scratch-2026-12-21-097474',
    'scratchpad',
    'local_0307e092-a501-4461-9a25-3b92a31a420f',
    'review',
    'rev1',
    'rev-codex',
    'codex-review',
    'code',
    'tmp',
    'b',
    'empty project',
    'Unknown Project',
  ])('leaves %s unsorted', (name) => expect(toProjectName(name)).toBe(UNSORTED_PROJECT))

  it.each(['code_with_cesar', 'codogotchi', 'coding-stats', 'art', 'reverb', 'constructor'])(
    'leaves %s alone',
    (name) => expect(toProjectName(name)).toBe(name),
  )
})

describe('mergeProjects', () => {
  it('adds up the time of merged projects and redoes what depends on it', () => {
    const merged = mergeProjects([
      { name: 'speakit', total_seconds: 1000, percent: 20, color: null },
      { name: 'subtitler', total_seconds: 1500, percent: 30, color: '#fff' },
      { name: 'subtitler-app', total_seconds: 2500.5, percent: 50, color: null },
    ])

    expect(merged.map(({ name, total_seconds }) => [name, total_seconds])).toEqual([
      ['subtitler', 4000.5],
      ['speakit', 1000],
    ])
    expect(merged[0]).toMatchObject({
      color: '#fff',
      digital: '1:06:40',
      decimal: '1.11',
      text: '1 hr 6 mins',
      percent: 80,
    })
  })

  it('copes with a day that has nothing', () => {
    expect(mergeProjects(null)).toEqual([])
    expect(mergeProjects([{ name: 'speakit', total_seconds: 0 }])[0]).toMatchObject({ percent: 0 })
  })
})

it('renameProjects keeps every stretch of work', () => {
  expect(
    renameProjects([
      { project: 'rev1', duration: 5 },
      { project: 'rev2', duration: 6 },
    ]),
  ).toEqual([
    { project: UNSORTED_PROJECT, duration: 5 },
    { project: UNSORTED_PROJECT, duration: 6 },
  ])
})

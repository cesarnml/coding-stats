import { mergeProjects } from '$lib/helpers/projectNames'
import type { SummariesResult } from '$src/types/wakatime'

export const DAYS_IN_WEEK = 7

export type SavedDay = Pick<SummariesResult['data'][number], 'projects' | 'range'> & {
  date: string
  updated_at: string | null
}

export type WeeklySummary = {
  start: string
  end: string
  /** False while a day is missing, or was last saved before it was over. */
  final: boolean
  total_seconds: number
  projects: { name: string; seconds: number }[]
}

/** A day's numbers can still grow until they've been saved after the day ended. */
export const isFinal = (day: Pick<SavedDay, 'updated_at' | 'range'>) =>
  Boolean(day.updated_at) && Date.parse(day.updated_at!) > Date.parse(day.range.end)

export function summarizeWeek(start: string, end: string, days: SavedDay[]): WeeklySummary {
  const projects = mergeProjects(days.flatMap((day) => day.projects ?? []))
    .map(({ name, total_seconds }) => ({ name, seconds: Math.round(total_seconds) }))
    .filter(({ seconds }) => seconds > 0)

  return {
    start,
    end,
    final: new Set(days.map(({ date }) => date)).size === DAYS_IN_WEEK && days.every(isFinal),
    total_seconds: projects.reduce((sum, { seconds }) => sum + seconds, 0),
    projects,
  }
}

/** Where time goes when its folder doesn't say which project it belongs to. */
export const UNSORTED_PROJECT = 'Odds and ends'

/** Folders that belong to a project with another name. */
const ALIASES: Record<string, string> = {
  'khun-speak': 'khun-speak-app',
  'khun-speak-app-distribution': 'khun-speak-app',
  'khun-speak-app-word-parts': 'khun-speak-app',
  'standup-job': 'daily-brief',
  'subtitler-app': 'subtitler',
  'usage-bar': 'atlas-bar',
}

/** Folders agents make for one job, and WakaTime's names for "don't know". */
const UNSORTED = [
  /^scratch(pad)?(-|$)/,
  /^local_[0-9a-f-]+$/,
  /^rev(iew|\d+)?(-|$)/,
  /^codex-review$/,
  /^[a-z]$/,
  /^(code|tmp|empty project|unknown project)$/i,
]

export const toProjectName = (name: string): string => {
  if (Object.hasOwn(ALIASES, name)) return ALIASES[name]
  return UNSORTED.some((pattern) => pattern.test(name)) ? UNSORTED_PROJECT : name
}

/** Every folder WakaTime may have filed a project's time under. */
export const foldersOf = (project: string): string[] => [
  project,
  ...Object.keys(ALIASES).filter((folder) => ALIASES[folder] === project),
]

type ProjectTime = { name: string; total_seconds: number }

/** One entry per project, longest first. Every field that depends on the time is redone. */
export function mergeProjects<T extends ProjectTime>(projects: T[] | null | undefined): T[] {
  const byName = new Map<string, T>()
  for (const project of projects ?? []) {
    const name = toProjectName(project.name)
    const seen = byName.get(name)
    byName.set(name, {
      ...(seen ?? project),
      name,
      total_seconds: (seen?.total_seconds ?? 0) + project.total_seconds,
    })
  }

  const merged = [...byName.values()].sort((a, b) => b.total_seconds - a.total_seconds)
  const total = merged.reduce((sum, { total_seconds }) => sum + total_seconds, 0)
  return merged.map((project) => ({ ...project, ...timeFields(project.total_seconds, total) }))
}

/** The same time in the other forms WakaTime sends it in. */
function timeFields(totalSeconds: number, dayTotal: number) {
  const whole = Math.floor(totalSeconds)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const seconds = whole % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  const unit = (n: number, name: string) => `${n} ${name}${n === 1 ? '' : 's'}`

  return {
    hours,
    minutes,
    seconds,
    digital: `${hours}:${pad(minutes)}:${pad(seconds)}`,
    decimal: (totalSeconds / 3600).toFixed(2),
    text: hours ? `${unit(hours, 'hr')} ${unit(minutes, 'min')}` : unit(minutes, 'min'),
    percent: dayTotal ? Number(((totalSeconds / dayTotal) * 100).toFixed(2)) : 0,
  }
}

/** For the timelines, where each stretch of work stays its own item. */
export const renameProjects = <T extends { project: string }>(durations: T[]): T[] =>
  durations.map((item) => ({ ...item, project: toProjectName(item.project) }))

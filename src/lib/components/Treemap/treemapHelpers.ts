import * as echarts from 'echarts'
import { formatTime, secPerHour } from '$lib/helpers/timeHelpers'
import type { SummariesResult } from '$src/types/wakatime'
import { ChartColor } from '$lib/helpers/chartHelpers'
import type { ComposeOption, TreemapSeriesOption } from 'echarts/types/dist/shared'
import type { GridComponentOption, TooltipComponentOption } from 'echarts/components'
export const getProjectFiles = (summaries: SummariesResult) => {
  if (!summaries.data) return []
  return [
    ...new Set(summaries.data.flatMap((summary) => summary.entities.map((entity) => entity.name))),
  ].filter((file) => !file.includes('node_modules') && !file.includes('generated'))
}

type Entity = SummariesResult['data'][number]['entities'][number]

const AGENTS_AND_APPS = 'Agents and apps'
const OTHER_FILES = 'Other files'

/** Where an entity sits in the chart: a path, with `/` between levels. */
const getTreePath = ({ name, type }: Entity, projectName: string) => {
  // Agent sessions and app windows have a title instead of a file path.
  if (type === 'app') {
    const agent = /^(Claude|Codex)( [0-9a-f]{8}-| rollout-|$)/.exec(name)?.[1]
    // A title can hold a path. Swap its slashes so it stays one block.
    return `${AGENTS_AND_APPS}/${agent ? `${agent} sessions` : name.replaceAll('/', '∕')}`
  }
  const folder = `/${projectName}/`
  const start = name.indexOf(folder)
  if (start === -1) return `${OTHER_FILES}/${name.split('/').at(-1)}`
  return name.slice(start + folder.length)
}

export const createProjectFileToTimeDict = (
  summaries: SummariesResult,
  projectName: string | undefined,
) => {
  if (!summaries.data || !projectName) return {}
  const projectFiles = new Set(getProjectFiles(summaries))
  const filesToTimeDict: Record<string, number> = {}
  summaries.data.forEach((summary) => {
    summary.entities.forEach((entity) => {
      if (!projectFiles.has(entity.name)) return
      const path = getTreePath(entity, projectName)
      filesToTimeDict[path] = (filesToTimeDict[path] ?? 0) + entity.total_seconds / secPerHour
    })
  })
  return filesToTimeDict
}

export const createTreemapData = (obj: any) => {
  const result: any[] = []

  for (const key in obj) {
    const value = obj[key]
    const path = key.split('/')
    let current = result

    // Traverse the tree map until we reach the leaf node
    for (let i = 0; i < path.length; i++) {
      const name = path[i]
      let child = current.find((item) => item.name === name)

      if (!child) {
        child = {
          name,
          path: path.slice(0, i + 1).join('/'),
          value: 0,
          children: [],
        }
        current.push(child)
      }

      child.value += value
      current = child.children
    }
  }

  return result
}

export const createTreemapOption = (
  data: any[],
  projectName: string | undefined,
): ComposeOption<GridComponentOption | TooltipComponentOption | TreemapSeriesOption> => ({
  grid: { left: 0, right: 0, top: 0, bottom: 0 },
  // tooltip: {
  //   formatter: function (info: any) {
  //     const value = info.value
  //     const treePathInfo = info.treePathInfo
  //     const treePath = []

  //     for (let i = 1; i < treePathInfo.length; i++) {
  //       treePath.push(treePathInfo[i].name)
  //     }

  //     return [
  //       '<div class="tooltip-title">' + echarts.format.encodeHTML(treePath.join('/')) + '</div>',
  //       'Time Spent: ' + `<strong>` + formatTime(value * secPerHour) + '</strong>',
  //     ].join('')
  //   },
  // },

  series: [
    {
      type: 'treemap',
      name: projectName,
      width: '95%',
      height: '95%',
      leafDepth: 1,
      drillDownIcon: '▶',
      label: {
        show: true,
        verticalAlign: 'middle',
        formatter: (params) => `${params.name}\n\n${formatTime(Number(params.value) * secPerHour)}`,
      },
      upperLabel: {
        show: true,
        color: ChartColor.Text,
        backgroundColor: ChartColor.Default,
        borderColor: ChartColor.Great,
        borderWidth: 0.1,
      },
      itemStyle: {
        borderColor: ChartColor.Text,
      },
      levels: [
        {
          upperLabel: {
            show: false,
          },
        },
        {
          colorSaturation: [0.35, 0.5],
          itemStyle: {
            borderWidth: 5,
            gapWidth: 1,
            borderColorSaturation: 0.6,
          },
        },
      ],
      data,
    },
  ],
})

<script lang="ts">
  import ActivityChart from '$lib/components/BarChart/ActivityChart.svelte'
  import BreakdownChart from '$lib/components/BarChart/BreakdownChart.svelte'
  import StackedBarChart from '$lib/components/BarChart/StackedBarChart.svelte'
  import WeekdaysBarChart from '$lib/components/BarChart/WeekdaysBarChart.svelte'
  import DateRangeSelect from '$lib/components/DateRangeSelect.svelte'
  import DailyGauge from '$lib/components/GaugeChart/DailyGauge.svelte'
  import PieChart from '$lib/components/PieChart/PieChart.svelte'
  import ProjectList from '$lib/components/ProjectList.svelte'
  import StatsPanel from '$lib/components/Stats/StatsPanel.svelte'
  import AiStatPanel from './AiStatPanel.svelte'
  import AiLinesPieChart from '$lib/components/AiLinesPieChart/AiLinesPieChart.svelte'
  import AiTokenBarChart from '$lib/components/AiTokenBarChart/AiTokenBarChart.svelte'
  import TimelineChart from '$lib/components/TimelineChart/TimelineChart.svelte'
  import { isSingleDay } from '$lib/helpers/dateRange'
  import { fromNow } from '$lib/helpers/timeHelpers'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()

  const summaries = $derived(data.summaries)
  const dateRange = $derived(data.dateRange)
  const maxDate = $derived(summaries.max_date ?? null)
  const latestUpdateCandidates = $derived(
    [data.durations?.updated_at, data.durationsByLanguage?.updated_at, maxDate].filter(
      (value): value is string => Boolean(value),
    ),
  )
  const latestUpdatedAt = $derived(
    latestUpdateCandidates.length > 0
      ? latestUpdateCandidates.reduce((latest, current) =>
          new Date(current).getTime() > new Date(latest).getTime() ? current : latest,
        )
      : null,
  )
  const maxDateFormatted = $derived(latestUpdatedAt ? fromNow(latestUpdatedAt) : null)
  const aiStats = $derived(
    summaries.data.reduce(
      (acc, day) => {
        acc.ai_additions += day.grand_total.ai_additions ?? 0
        acc.ai_deletions += day.grand_total.ai_deletions ?? 0
        acc.human_additions += day.grand_total.human_additions ?? 0
        acc.human_deletions += day.grand_total.human_deletions ?? 0
        acc.total_tokens +=
          (day.grand_total.ai_input_tokens ?? 0) + (day.grand_total.ai_output_tokens ?? 0)
        return acc
      },
      {
        ai_additions: 0,
        ai_deletions: 0,
        human_additions: 0,
        human_deletions: 0,
        total_tokens: 0,
      },
    ),
  )
</script>

<svelte:head>
  <title>Coding Stats</title>
</svelte:head>

<div class="space-y-4 px-2 md:px-4">
  <div class="flex items-center justify-between">
    <div>
      {#if maxDateFormatted}
        <p class="text-xs text-base-content/50">Updated {maxDateFormatted}</p>
      {/if}
    </div>
    <DateRangeSelect {dateRange} />
  </div>
  <StatsPanel {summaries} {dateRange} showFullPanel />
  <AiStatPanel {aiStats} />
  <ActivityChart durations={data.durations} itemType="project" />
  <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
    <AiLinesPieChart {summaries} />
    <AiTokenBarChart {summaries} />
  </div>
  <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
    <BreakdownChart {summaries} {dateRange} title="Project Breakdown" />
    {#if !isSingleDay(dateRange)}
      <WeekdaysBarChart {summaries} />
    {/if}
    <StackedBarChart {summaries} itemsType="projects" title="Coding Time By Project" />
    <StackedBarChart {summaries} itemsType="categories" title="Coding Time By Category" />
    <PieChart {summaries} title="Languages" />
    {#if !isSingleDay(dateRange)}
      <DailyGauge {summaries} title="Discipline Gauge" />
    {/if}
    <TimelineChart durations={data.durations} itemType="project" />
    <TimelineChart durations={data.durationsByLanguage} itemType="language" />
  </div>
  <ProjectList {summaries} {dateRange} />
</div>

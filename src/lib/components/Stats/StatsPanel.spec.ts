import { render, screen } from '@testing-library/svelte'
import StatsPanel from './StatsPanel.svelte'
import type { DateRange } from '$lib/helpers/dateRange'
import { summaries } from '$src/mocks/testData'
import { computeAverageSeconds, computeHolidayCount, computeTotalSeconds } from './summariesHelpers'
import { formatTime } from '$lib/helpers/timeHelpers'
import type { SummariesResult } from '$src/types/wakatime'

const dateRange: DateRange = { range: 'Last 7 Days', start: '2026-12-22', end: '2026-12-28' }

describe('StatsPanel', () => {
  it('renders a compact stats panel with correct titles and values', async () => {
    const props = {
      summaries,
      dateRange,
      showFullPanel: false,
    }
    render(StatsPanel, props)

    expect(screen.getByText('Total Hours')).toBeInTheDocument()
    expect(screen.getByText(formatTime(computeTotalSeconds(summaries)))).toBeInTheDocument()

    expect(screen.getByText('Daily Average')).toBeInTheDocument()
    expect(screen.getByText(formatTime(computeAverageSeconds(summaries)))).toBeInTheDocument()

    expect(screen.getByText('No Code Days')).toBeInTheDocument()
    expect(screen.getByText(`${computeHolidayCount(summaries)} days`)).toBeInTheDocument()

    expect(screen.queryByText('Top Project')).not.toBeInTheDocument()
    expect(screen.queryByText('Top Language')).not.toBeInTheDocument()
  })
  it('renders a full stats panel with correct titles and values', async () => {
    const props = {
      summaries,
      dateRange,
      showFullPanel: true,
    }
    render(StatsPanel, props)

    expect(screen.getByText('Total Hours')).toBeInTheDocument()
    expect(screen.getByText(formatTime(computeTotalSeconds(summaries)))).toBeInTheDocument()

    expect(screen.getByText('Daily Average')).toBeInTheDocument()
    expect(screen.getByText(formatTime(computeAverageSeconds(summaries)))).toBeInTheDocument()

    expect(screen.getByText('No Code Days')).toBeInTheDocument()
    expect(screen.getByText(`${computeHolidayCount(summaries)} days`)).toBeInTheDocument()

    expect(screen.getByText('Top Project')).toBeInTheDocument()
    expect(screen.getByText('Top Language')).toBeInTheDocument()
  })
  it('renders a fallback top project message', async () => {
    const summaries = {
      data: [
        {
          projects: [
            {
              name: '',
              total_seconds: 0,
            },
          ],
          languages: [
            {
              name: '',
              total_seconds: 0,
            },
          ],
          grand_total: {
            total_seconds: 3600,
          },
        },
      ],
    } as unknown as SummariesResult

    const props = {
      summaries,
      dateRange,
      showFullPanel: true,
    }
    render(StatsPanel, props)

    expect(screen.getByText('N/A')).toBeInTheDocument()
  })
  it('links the top project to the dates on screen', () => {
    const fixed: DateRange = { range: 'Custom', start: '2026-12-20', end: '2026-12-26' }
    render(StatsPanel, { summaries, dateRange: fixed, showFullPanel: true })
    expect(screen.getByRole('link').getAttribute('href')).toMatch(
      /^\/projects\/.+\?start=2026-12-20&end=2026-12-26$/,
    )
  })
  it('leaves out the daily average for a single day', () => {
    const day: DateRange = { range: 'Custom', start: '2026-12-20', end: '2026-12-20' }
    render(StatsPanel, { summaries, dateRange: day })
    expect(screen.queryByText('Daily Average')).not.toBeInTheDocument()
  })
})

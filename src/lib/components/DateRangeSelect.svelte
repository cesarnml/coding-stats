<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/stores'
  import { ApiEndpoint, WakaApiRange } from '$lib/constants'
  import { toFixedSearch, toRelativeSearch, type DateRange } from '$lib/helpers/dateRange'
  import { profile } from '$lib/stores/profile'
  import dayjs from 'dayjs'

  const FEEDBACK_MS = 2000

  let { dateRange }: { dateRange: DateRange } = $props()

  const today = dayjs().format('YYYY-MM-DD')

  // These follow the page, and hold a pick until the page catches up with it.
  let selected = $derived(dateRange.range)
  let start = $derived(dateRange.range === WakaApiRange.Custom ? dateRange.start : '')
  let end = $derived(dateRange.range === WakaApiRange.Custom ? dateRange.end : '')

  let copyFeedback = $state('')
  let feedbackTimer: ReturnType<typeof setTimeout>

  function persistRange(range: string) {
    if (!$profile?.id) return
    fetch(ApiEndpoint.SupabaseProfiles, {
      method: 'POST',
      body: JSON.stringify({ id: $profile.id, range }),
    }).catch((err) => console.error('Failed to persist range:', err))
  }

  function open(search: string) {
    if (search === $page.url.search) return
    goto(search, { noScroll: true, keepFocus: true })
  }

  function onRangeChange() {
    if (selected === WakaApiRange.Custom) return
    open(toRelativeSearch(selected))
    persistRange(selected)
  }

  function onCustomDateChange() {
    if (start && end && start <= end) open(toFixedSearch({ start, end }))
  }

  async function copyLink() {
    clearTimeout(feedbackTimer)
    const { origin, pathname } = $page.url
    try {
      await navigator.clipboard.writeText(`${origin}${pathname}${toFixedSearch(dateRange)}`)
      copyFeedback = 'Link copied'
    } catch {
      copyFeedback = "Couldn't copy the link"
    }
    feedbackTimer = setTimeout(() => (copyFeedback = ''), FEEDBACK_MS)
  }
</script>

<div class="flex flex-wrap items-center gap-2 sm:justify-end">
  <select
    class="select-accent select w-full bg-neutral-focus text-accent sm:w-fit"
    bind:value={selected}
    onchange={onRangeChange}
    title="Select date range"
    autocomplete="off"
  >
    {#each Object.values(WakaApiRange) as range (range)}
      <option value={range}>
        {range}
      </option>
    {/each}
  </select>

  {#if selected === WakaApiRange.Custom}
    <input
      type="date"
      class="input input-bordered input-accent bg-neutral-focus text-accent sm:w-40"
      max={today}
      bind:value={start}
      onchange={onCustomDateChange}
      aria-label="Start date"
    />
    <input
      type="date"
      class="input input-bordered input-accent bg-neutral-focus text-accent sm:w-40"
      max={today}
      bind:value={end}
      onchange={onCustomDateChange}
      aria-label="End date"
    />
  {/if}

  <button class="btn btn-ghost btn-sm w-full sm:w-48" type="button" onclick={copyLink}>
    {copyFeedback || 'Copy link to these dates'}
  </button>
  <span class="sr-only" role="status">{copyFeedback}</span>
</div>

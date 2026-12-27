<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/stores'
  import { Url } from '$lib/constants'
  import { findDateRange, withDateRange } from '$lib/helpers/dateRange'
  import { dropdown } from '$lib/stores/dropdown'
  import type { Snippet } from 'svelte'

  let { children }: { children?: Snippet } = $props()
</script>

<button
  type="button"
  onclick={() => {
    dropdown.close()
    goto(withDateRange(Url.Home, findDateRange($page.url)))
  }}
>
  {@render children?.()}
</button>

<script lang="ts">
  import { page } from '$app/stores'
  import SearchInput from '$lib/components/common/SearchInput.svelte'
  import { Url } from '$lib/constants.js'
  import { ChartColor } from '$lib/helpers/chartHelpers.js'
  import { findDateRange, withDateRange } from '$lib/helpers/dateRange'
  import { upsertProject, type ProjectUpsert } from '$lib/supabase/projects'
  import { project } from '$lib/stores/project.js'

  let { data } = $props()

  let failedProject = $state('')

  const saveProject = async (patch: ProjectUpsert) => {
    failedProject = ''
    const row = await upsertProject(data.supabase, patch)
    if (!row) {
      failedProject = patch.name
      return
    }
    const existing = ($project ?? []).some((p) => p.name === row.name)
    if (existing) {
      project.update(row)
    } else {
      project.add(row)
    }
  }

  const onTrackProject = (name: string) => saveProject({ name, is_tracked: true })
  const onUnTrackProject = (name: string) => saveProject({ name, is_tracked: false })
  const onColorChange = (name: string, color: string) => saveProject({ name, color })

  const getInputValue = (event: Event) =>
    event.target instanceof HTMLInputElement ? event.target.value : ''

  const isTracked = (name: string) => ($project ?? []).find((p) => p.name === name)?.is_tracked
</script>

<div class="space-y-8">
  <SearchInput query={data.q} />
  {#if failedProject}
    <p role="alert" class="alert alert-error">
      Couldn't save {failedProject}. Reload the page and try again.
    </p>
  {/if}
  <ul class="w-full space-y-4 px-4">
    {#each data.wakaProjects.data as { name } (name)}
      <li class="flex items-center gap-4">
        <div class="inline-flex flex-col">
          <input
            class="project-color"
            type="color"
            value={$project?.find((p) => p.name === name)?.color ?? ChartColor.Icon}
            onchange={(event) => onColorChange(name, getInputValue(event))}
          />
        </div>
        <a
          class="link-hover link mr-auto line-clamp-1 text-ellipsis font-semibold text-neutral-content"
          href={withDateRange(Url.ProjectDetail(name), findDateRange($page.url))}>{name}</a
        >
        {#if isTracked(name)}
          <button class="btn-sm btn" type="button" onclick={() => onUnTrackProject(name)}
            >Tracking</button
          >
        {:else}
          <button
            class="btn-secondary btn-sm btn"
            type="button"
            onclick={() => onTrackProject(name)}>Track</button
          >
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style lang="postcss">
  .project-color {
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    width: 30px;
    height: 30px;
    background-color: transparent;
    cursor: pointer;
    border-radius: 50%;
  }
  .project-color::-webkit-color-swatch {
    border-radius: 50%;
    border: none;
  }

  .project-color::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  .project-color::-moz-color-swatch,
  .project-color::-moz-focus-inner {
    border-radius: 50%;
    border: none;
  }
  .project-color::-moz-focus-inner {
    padding: 0;
  }
</style>

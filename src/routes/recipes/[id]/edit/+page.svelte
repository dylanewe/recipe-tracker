<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import RecipeEditor from '#lib/components/RecipeEditor.svelte';
  import type { PageProps } from './$types';
  let { data, form }: PageProps = $props();
  const source = $derived(form?.source ?? data.source);
  const back = $derived(`/recipes/${data.id}?version=${source}`);
</script>

<svelte:head><title>Edit recipe · Supper Notes</title></svelte:head>
<div class="app-editor">
  <a href={back} class="sn-button sn-button--quiet app-back"><Icon name="left" size={17} /> Back to v{source}</a>
  <header class="app-page-head">
    <h1 class="sn-display">Edit recipe</h1>
    <p class="sn-help">Starting from <strong>v{source}</strong> of {data.draft.title}.</p>
  </header>
  {#key `${data.id}/${source}`}
    <RecipeEditor initial={data.draft} submitted={form?.draft} initialIssues={form?.issues} message={form?.message}
      {back} version={{ id: data.id, source, latest: form?.latest ?? data.latest, increment: form?.increment === 'major' ? 'major' : 'minor' }} />
  {/key}
</div>

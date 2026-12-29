<script lang="ts">
  import { emptyDraft } from '#lib/recipe.ts';
  import Icon from '#lib/components/Icon.svelte';
  import RecipeEditor from '#lib/components/RecipeEditor.svelte';
  import type { PageProps } from './$types';
  let { form }: PageProps = $props();
</script>

<svelte:head><title>New recipe · Supper Notes</title></svelte:head>
<div class="app-editor">
  <a href="/" class="sn-button sn-button--quiet app-back"><Icon name="left" size={17} /> Recipe box</a>
  <header class="app-page-head">
    <p class="sn-eyebrow">First version · v1.0</p>
    <h1 class="sn-display">New recipe</h1>
  </header>
  <RecipeEditor initial={emptyDraft()} submitted={form?.draft} initialIssues={form?.issues} message={form?.message} back="/" />
</div>

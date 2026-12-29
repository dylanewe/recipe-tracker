<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import Rating from '#lib/design-system/Rating.svelte';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<svelte:head><title>Recipe box · Supper Notes</title><meta name="description" content="Your Supper Notes recipe box." /></svelte:head>

<header class="app-line app-line--spread collection-head">
  <div class="app-page-head">
    <h1 class="sn-display">The recipe box</h1>
    <p class="sn-help sn-measure">{data.entries.length} {data.entries.length === 1 ? 'recipe' : 'recipes'}</p>
  </div>
  <a class="sn-button" href="/recipes/new"><Icon name="plus" size={17} /> New recipe</a>
</header>

{#if !data.entries.length}
  <section class="sn-card empty" aria-labelledby="empty-title">
    <span class="sn-badge empty-icon"><Icon name="bowl" size={24} /></span>
    <div>
      <h2 class="sn-title" id="empty-title">Start with something you love to cook.</h2>
      <p class="sn-help">Add your ingredients and steps. You can save new versions as you make it again.</p>
      <a class="sn-button sn-button--quiet" href="/recipes/new">Write your first recipe <Icon name="right" size={16} /></a>
    </div>
  </section>
{:else}
  <ul class="recipe-cards" role="list" aria-label="Your recipes">
    {#each data.entries as entry (entry.id)}
      <li class="sn-card recipe-card">
        <div class="app-line">
          <span class="sn-badge sn-badge--citrus sn-badge--version"><Icon name="layers" size={14} /> v{entry.version}</span>
          {#if entry.pinned}<span class="sn-badge sn-badge--success"><Icon name="pin" size={14} /> Favorite</span>{/if}
        </div>
        <h2 class="sn-title"><a href={`/recipes/${entry.id}`}><span>{entry.recipe.title}</span><Icon name="right" size={19} /></a></h2>
        {#if entry.recipe.description}<p class="sn-help card-description">{entry.recipe.description}</p>{/if}
        <div class="app-line app-line--spread sn-help card-footer">
          <span class="sn-measure">Serves {entry.recipe.servings}{entry.components ? ` · ${entry.components} ${entry.components === 1 ? 'component' : 'components'}` : ''}</span>
          {#if entry.recipe.rating}
            <span class="app-line card-rating"><Rating readonly value={entry.recipe.rating} /><span class="sn-measure" aria-hidden="true">{entry.recipe.rating}</span></span>
          {:else}<span>Not rated</span>{/if}
        </div>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .collection-head { align-items: flex-end; margin-bottom: var(--sn-space-6); }
  .collection-head .app-page-head { margin: 0; }
  .empty { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--sn-space-3) var(--sn-space-4); }
  .empty-icon { justify-content: center; width: 2.75rem; height: 2.75rem; color: var(--sn-action); border-radius: var(--sn-radius-field); }
  .empty p { margin-top: var(--sn-space-2); }
  .empty .sn-button { margin: var(--sn-space-1) 0 0 calc(-1 * var(--sn-space-4)); }
  .recipe-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: var(--sn-space-4); margin: 0; padding: 0; list-style: none; }
  .recipe-card { position: relative; display: flex; flex-direction: column; gap: var(--sn-space-2); padding: var(--sn-space-4); }
  .recipe-card:hover, .recipe-card:focus-within { border-color: var(--sn-control-line); }
  .recipe-card a { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--sn-space-2); min-height: var(--sn-target); padding-block: var(--sn-space-2); text-decoration: none; }
  .recipe-card a :global(svg) { color: var(--sn-action); flex: none; }
  .recipe-card a:hover { text-decoration: underline; }
  .recipe-card a::after { content: ''; position: absolute; inset: 0; border-radius: var(--sn-radius-card); }
  .card-description { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; overflow-wrap: anywhere; }
  .card-footer { margin-top: auto; padding-top: var(--sn-space-3); border-top: 1px solid var(--sn-line); }
  .card-rating { gap: var(--sn-space-1); }
</style>

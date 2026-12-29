<script lang="ts">
  import { enhance, type SubmitFunction } from '$app/forms';
  import { beforeNavigate } from '$app/navigation';
  import Icon from '#lib/components/Icon.svelte';
  import RecipeContents from '#lib/components/RecipeContents.svelte';
  import Rating from '#lib/design-system/Rating.svelte';
  import type { PageProps } from './$types';
  let { data, form }: PageProps = $props();
  const recipe = $derived(data.snapshot.recipe);
  const label = $derived(data.snapshot.label);
  const base = $derived(`/recipes/${data.id}`);
  const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
  let pending = $state<'pin' | 'unpin'>();
  let request = 0;

  beforeNavigate(({ from, to }) => {
    if (from?.url.pathname !== to?.url.pathname || from?.url.search !== to?.url.search) {
      // The request can still save a pin, but its redirect should not interrupt navigation.
      request += 1;
      pending = undefined;
    }
  });

  function favorite(action: 'pin' | 'unpin'): SubmitFunction {
    return ({ cancel }) => {
      if (pending) { cancel(); return; }
      const id = ++request;
      pending = action;
      return async ({ update }) => {
        if (id !== request) return;
        try { await update(); } finally { if (id === request) pending = undefined; }
      };
    };
  }
</script>

<svelte:head><title>{recipe.title} · Supper Notes</title></svelte:head>
<a href="/" class="sn-button sn-button--quiet app-back"><Icon name="left" size={17} /> Recipe box</a>

<div class="app-stack">
  {#key `${data.id}/${label}`}
    <RecipeContents {recipe}>
      {#snippet heading()}
        <header class="sn-recipe-head recipe-heading">
          <div class="app-line app-line--spread">
            <p class="sn-eyebrow recipe-kicker"><Icon name="bowl" size={17} /> Recipe snapshot</p>
            <span class="sn-badge sn-badge--citrus sn-badge--version"><Icon name="layers" size={14} /><span aria-hidden="true">v{label}</span><span class="sn-visually-hidden">Recipe version {label}</span></span>
          </div>
          <div class="recipe-name">
            <h1 class="sn-section-title">{recipe.title}</h1>
            {#if recipe.description}<p class="app-prose">{recipe.description}</p>{/if}
          </div>
          <div class="app-line app-line--spread">
            <div class="app-line sn-help">
              <span class="sn-measure">Serves {recipe.servings}</span>
              {#if recipe.rating}
                <Rating readonly value={recipe.rating} />
                <span class="sn-measure" aria-hidden="true">{recipe.rating} / 5</span>
              {:else}<span>Not rated</span>{/if}
            </div>
            <div class="app-line recipe-actions">
              <a class="sn-button sn-button--quiet" href="#version-history">History</a>
              <a class="sn-button sn-button--secondary" href={`${base}/edit?version=${label}`}><Icon name="pen" size={17} /> Edit v{label}</a>
            </div>
          </div>
        </header>
      {/snippet}
    </RecipeContents>
  {/key}

  <section class="sn-card app-stack" id="version-history" tabindex="-1" aria-labelledby="history-heading">
    <div class="app-line app-line--spread">
      <div>
        <h2 class="sn-title" id="history-heading">Version history</h2>
        <p class="sn-help history-hint">{data.pinned ? `Favorite v${data.pinned} opens by default.` : 'The latest version opens by default.'}</p>
      </div>
      {#if data.latest !== label}
        <a class="sn-button sn-button--quiet" href={`${base}?version=${data.latest}`}>Go to latest v{data.latest} <Icon name="right" size={16} /></a>
      {/if}
    </div>
    <nav aria-label="Recipe versions">
      <ul class="app-line version-links" role="list">
        {#each data.history as item (item.label)}
          <li><a class="sn-button sn-button--secondary" aria-current={item.label === label ? 'page' : undefined} href={`${base}?version=${item.label}`}>
            <strong class="sn-measure">v{item.label}</strong>{#if item.label === data.latest}<span class="sn-badge">Latest</span>{/if}{#if item.label === data.pinned}<span class="sn-badge sn-badge--success"><Icon name="pin" size={13} /> Favorite</span>{/if}
          </a></li>
        {/each}
      </ul>
    </nav>
    <div class="app-line app-line--spread history-tools">
      <p class="sn-help">Viewing <strong>v{label}</strong> · <time datetime={data.snapshot.savedAt}>{date.format(new Date(data.snapshot.savedAt))}</time></p>
      <div class="app-line">
        {#if data.pinned !== label}
          <form method="POST" action="?/pin" {@attach enhance(favorite('pin'))}>
            <input type="hidden" name="version" value={label} />
            <button class="sn-button sn-button--secondary" type="submit" disabled={!!pending} aria-busy={pending === 'pin'}>
              {#if pending !== 'pin'}<Icon name="pin" size={16} />{/if} {pending === 'pin' ? 'Pinning…' : data.pinned ? 'Make this the favorite' : 'Pin as favorite'}
            </button>
          </form>
        {/if}
        {#if data.pinned}
          <form method="POST" action="?/unpin" {@attach enhance(favorite('unpin'))}>
            <button class="sn-button sn-button--quiet" type="submit" disabled={!!pending} aria-busy={pending === 'unpin'}>{pending === 'unpin' ? 'Unpinning…' : `Unpin v${data.pinned}`}</button>
          </form>
        {/if}
      </div>
    </div>
    {#if form?.pinError}<p class="sn-feedback sn-feedback--error" role="alert">{form.pinError}</p>{/if}
  </section>
</div>

<style>
  .recipe-heading { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--sn-space-4); }
  .recipe-kicker { display: flex; gap: var(--sn-space-2); align-items: center; color: var(--sn-action); }
  .recipe-name h1 { max-width: 39ch; text-wrap: balance; }
  .recipe-actions { gap: var(--sn-space-1); }
  .recipe-name p { max-width: 65ch; margin-top: var(--sn-space-2); color: var(--sn-muted); }
  .history-hint { margin-top: var(--sn-space-1); }
  .version-links { margin: 0; padding: 0; list-style: none; }
  .version-links a { padding-inline: var(--sn-space-3); flex-wrap: wrap; }
  .version-links a[aria-current='page'] { color: var(--sn-on-citrus); background: var(--sn-citrus); border-color: var(--sn-control-line); }
  .version-links a:hover { text-decoration: underline; }
  .history-tools { border-top: 1px solid var(--sn-line); padding-top: var(--sn-space-3); }
</style>

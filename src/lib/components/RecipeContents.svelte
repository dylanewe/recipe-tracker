<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { limits, parseServings, type Recipe } from '#lib/recipe.ts';
  import Servings from '#lib/design-system/Servings.svelte';
  import CookGroup from './CookGroup.svelte';
  import Icon from './Icon.svelte';

  let { recipe, heading }: { recipe: Recipe; heading: Snippet } = $props();
  let servingsInput = $state(untrack(() => String(recipe.servings)));
  const parsed = $derived(parseServings(servingsInput));
  const servings = $derived(parsed ?? recipe.servings);
  const invalid = $derived(servingsInput !== '' && parsed === null);
  const hasMain = $derived(recipe.ingredients.length > 0 || recipe.steps.length > 0);
  const groups = $derived([
    ...(hasMain ? [{ name: 'Main recipe', ingredients: recipe.ingredients, steps: recipe.steps }] : []),
    ...recipe.components
  ]);
</script>

{#snippet servingTools()}
  <section class="serving-bar" aria-labelledby="scale-heading">
    <div class="app-line app-line--spread">
      <div>
        <h2 class="sn-title" id="scale-heading">Scale servings</h2>
        <p class="sn-help" id="serving-hint">Written for {recipe.servings}. Scaling doesn’t edit the recipe.</p>
      </div>
      <div class="app-line serving-actions">
        <Servings value={servings} bind:text={servingsInput} max={limits.servings} inputLabel="Servings to cook"
          placeholder={String(recipe.servings)} describedby={invalid ? 'serving-error' : 'serving-hint'} {invalid} />
        <button class="sn-button sn-button--quiet" type="button" disabled={!servingsInput || (!invalid && servings === recipe.servings)} onclick={() => { servingsInput = String(recipe.servings); }}>Reset</button>
      </div>
    </div>
    <p class="sn-visually-hidden" aria-live="polite">Amounts for {servings} servings</p>
    {#if invalid}<p class="sn-help sn-help--error" id="serving-error">Enter a whole number from 1 to {limits.servings} to scale. Showing original amounts.</p>{/if}
  </section>
{/snippet}

{#each groups as group, i (i)}
  {const main = $derived(hasMain && i === 0)}
  <article class="sn-card sn-card--recipe">
    {#if i === 0}
      {@render heading()}
      {@render servingTools()}
    {/if}
    <section aria-labelledby={`cook-group-${i}`}>
      <header class="sn-recipe-head group-head">
        <h2 class="sn-title" id={`cook-group-${i}`}>{group.name}</h2>
        {#if !main}<span class="sn-badge"><Icon name="layers" size={14} /> Component {i + (hasMain ? 0 : 1)}</span>{/if}
      </header>
      <CookGroup ingredients={group.ingredients} steps={group.steps} base={recipe.servings} {servings} />
    </section>
  </article>
{:else}
  <article class="sn-card sn-card--recipe">{@render heading()}{@render servingTools()}</article>
{/each}

{#if recipe.results}
  <section class="sn-card results" aria-labelledby="results-heading">
    <p class="sn-eyebrow">Tasting notes</p>
    <h2 class="sn-title" id="results-heading">Results</h2>
    <p class="app-prose">{recipe.results}</p>
  </section>
{/if}

<style>
  .serving-bar { padding: var(--sn-space-3) clamp(var(--sn-space-4), 3vw, var(--sn-space-8)); background: var(--sn-inset); }
  .serving-bar .sn-help { margin-block-start: var(--sn-space-1); }
  .serving-actions { gap: var(--sn-space-2); }
  .serving-actions > .sn-button { padding-inline: var(--sn-space-3); }
  .group-head { align-items: center; padding-block: var(--sn-space-4); }
  .results { display: grid; gap: var(--sn-space-2); }
  .results .sn-eyebrow { color: var(--sn-action); }
</style>

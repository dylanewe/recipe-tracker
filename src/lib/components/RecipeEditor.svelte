<script lang="ts">
  import { enhance, type SubmitFunction } from '$app/forms';
  import { beforeNavigate } from '$app/navigation';
  import { onMount, tick, untrack } from 'svelte';
  import { emptyGroup, limits, nextVersion, type Increment, type Issues, type RecipeDraft } from '#lib/recipe.ts';
  import GroupEditor from './GroupEditor.svelte';
  import Icon from './Icon.svelte';
  import Issue from './Issue.svelte';
  import MoveControls from './MoveControls.svelte';
  import Rating from '#lib/design-system/Rating.svelte';

  let { initial, submitted, initialIssues, message, back, version }: {
    initial: RecipeDraft; submitted?: RecipeDraft; initialIssues?: Issues; message?: string; back: string;
    version?: { id: string; latest: string; source: string; increment?: Increment };
  } = $props();

  const cleanDraft = untrack(() => JSON.stringify(initial));
  let draft = $state<RecipeDraft>(untrack(() => structuredClone(submitted ?? initial)));
  let issues = $state<Issues>(untrack(() => ({ ...initialIssues })));
  let increment = $state<Increment>(untrack(() => version?.increment ?? 'minor'));
  let alert = $state<HTMLElement>();
  let ready = $state(false);
  let saving = $state(false);
  let saveError = $state('');
  let finishingSave = false;
  let discardSaveResult = false;
  let rowMessage = $state('');

  async function announce(text: string) {
    rowMessage = '';
    await tick();
    rowMessage = text;
  }

  function discardPendingSave() {
    // Do not let a submitted action replace the chosen destination, even while it loads.
    discardSaveResult = true;
  }

  beforeNavigate(({ type, from, to, willUnload, cancel }) => {
    if (finishingSave) return;
    if (!willUnload && from && to && from.url.origin === to.url.origin && from.url.pathname === to.url.pathname
      && from.url.search === to.url.search && from.url.hash !== to.url.hash) return;
    const dirty = increment !== 'minor' || JSON.stringify(draft) !== cleanDraft;
    if (type === 'leave') {
      // The browser owns this warning. Keep the result eligible until pagehide confirms departure.
      if (dirty) cancel();
      return;
    }
    if (dirty && !confirm('Leave this recipe editor? Your unsaved changes will be lost.')) {
      cancel();
      return;
    }
    discardPendingSave();
  });

  onMount(() => {
    ready = true;
    if (message || Object.keys(issues).length) alert?.focus();
    window.addEventListener('pagehide', discardPendingSave);
    return () => {
      window.removeEventListener('pagehide', discardPendingSave);
      discardPendingSave();
    };
  });

  const save: SubmitFunction<undefined, { issues?: Issues }> = ({ formData, cancel }) => {
    if (saving) { cancel(); return; }
    saving = true;
    discardSaveResult = false;
    formData.set('draft', JSON.stringify(draft));
    return async ({ result, update }) => {
      try {
        if (discardSaveResult) return;
        if (result.type === 'error') {
          saveError = 'The notebook could not confirm this save. Your draft is still here. Check the recipe box in a new tab before retrying.';
        } else {
          saveError = '';
          finishingSave = result.type === 'redirect' || result.type === 'success';
          // A canceled browser Back can still show the destination URL until history rolls back.
          await update({ navigate: false });
          if (result.type === 'failure') issues = { ...result.data?.issues };
        }
      } finally {
        finishingSave = false;
        saving = false;
      }
      if (result.type === 'failure' || result.type === 'error') {
        await tick();
        alert?.focus();
      }
    };
  };

  function clearGroup(prefix: string) {
    issues = Object.fromEntries(Object.entries(issues).filter(([id]) => id !== prefix && !id.startsWith(`${prefix}-`)));
  }
  async function focus(id: string) {
    await tick();
    document.getElementById(id)?.focus();
  }
  function addComponent() {
    if (draft.components.length >= limits.components) return;
    delete issues.components;
    delete issues.main;
    draft.components.push({ name: '', ...emptyGroup() });
    void focus(`part-${draft.components.length - 1}-name`);
  }
  function moveComponent(i: number, direction: -1 | 1) {
    clearGroup('part');
    const to = i + direction;
    draft.components.splice(to, 0, ...draft.components.splice(i, 1));
    void focus(`part-${to}-name`);
    void announce(`Moved component ${i + 1} to position ${to + 1} of ${draft.components.length}.`);
  }
  function removeComponent(i: number) {
    const part = draft.components[i];
    if ((part.name.trim() || part.ingredients.some((row) => row.name.trim() || row.amount.trim() || row.unit.trim())
      || part.steps.some((row) => row.text.trim())) && !confirm(`Remove ${part.name.trim() || `component ${i + 1}`} and its ingredients and steps from this draft?`)) return;
    clearGroup('part');
    delete issues.components;
    draft.components.splice(i, 1);
    void focus(draft.components.length ? `part-${Math.min(i, draft.components.length - 1)}-name` : 'add-component');
    void announce(`Removed component ${i + 1}.`);
  }
</script>

{#if saveError || message || Object.keys(issues).length}
  <section class="sn-feedback sn-feedback--error error-summary" aria-label="Recipe could not be saved" tabindex="-1" bind:this={alert}>
    <h2 class="sn-title">Before you save</h2>
    {#if saveError || message}<p>{saveError || message}</p>{/if}
    {#if Object.keys(issues).length}
      <ul>{#each Object.entries(issues) as [id, issue] (id)}<li><a href={`#${id}`}>{issue}</a></li>{/each}</ul>
    {/if}
  </section>
{/if}

<noscript><p class="sn-feedback sn-feedback--error">Turn on JavaScript to edit and organize the rows in your recipe.</p></noscript>
<p class="sn-visually-hidden" role="status">{saving ? 'Saving recipe…' : ''}</p>
<p class="sn-visually-hidden" aria-live="polite" aria-atomic="true">{rowMessage}</p>
<form method="POST" enctype="multipart/form-data" class="app-stack" {@attach enhance(save)}>
  <div class="app-stack" inert={!ready || saving}>
    <section class="sn-card app-stack editor-section" aria-labelledby="basics-heading">
      <h2 class="sn-title" id="basics-heading">The basics</h2>
      <div class="basics-grid">
        <div class="sn-field">
          <label class="sn-label" for="title">Recipe title <span class="field-note">required</span></label>
          <input class="sn-control" id="title" bind:value={draft.title} placeholder="Swedish meatballs" aria-required="true" aria-invalid={!!issues.title} aria-describedby={issues.title ? 'title-issue' : undefined} />
          <Issue id="title" message={issues.title} />
        </div>
        <div class="sn-field">
          <label class="sn-label" for="servings">Base servings <span class="field-note">required</span></label>
          <input class="sn-control sn-measure" id="servings" bind:value={draft.servings} inputmode="numeric" aria-required="true" aria-invalid={!!issues.servings} aria-describedby={issues.servings ? 'servings-issue' : undefined} />
          <Issue id="servings" message={issues.servings} />
        </div>
      </div>
      <div class="sn-field">
        <label class="sn-label" for="description">Description <span class="field-note">optional</span></label>
        <textarea class="sn-control recipe-notes" id="description" bind:value={draft.description} rows="2" aria-invalid={!!issues.description} aria-describedby={issues.description ? 'description-issue' : undefined}></textarea>
        <Issue id="description" message={issues.description} />
      </div>
    </section>

    <section class="sn-card app-stack editor-section" aria-labelledby="method-heading" id="main" tabindex="-1">
      <div class="editor-head"><h2 class="sn-title" id="method-heading">Main recipe</h2><p class="sn-help">Add the shared ingredients and steps here. If everything belongs in components, leave this section blank.</p></div>
      <Issue id="main" message={issues.main} />
      <GroupEditor group={draft} prefix="main" {issues} {announce} changed={() => clearGroup('main')} />
    </section>

    <section class="sn-card app-stack editor-section" aria-labelledby="components-heading" id="components" tabindex="-1">
      <div class="editor-head"><h2 class="sn-title" id="components-heading">Components <span class="field-note">optional</span></h2><p class="sn-help">Use components for things you make separately, like a sauce or a filling.</p></div>
      <Issue id="components" message={issues.components} />
      {#each draft.components as part, i (part)}
        {const prefix = $derived(`part-${i}`)}
        <section class="app-stack component-editor" id={prefix} aria-label={`Component ${i + 1}`} tabindex="-1">
          <div class="component-editor-head">
            <div class="sn-field">
              <label class="sn-label" for={`${prefix}-name`}>Component {i + 1} name</label>
              <input class="sn-control" id={`${prefix}-name`} bind:value={part.name} placeholder="Mashed potatoes" aria-invalid={!!issues[`${prefix}-name`]} aria-describedby={issues[`${prefix}-name`] ? `${prefix}-name-issue` : undefined} />
              <Issue id={`${prefix}-name`} message={issues[`${prefix}-name`]} />
            </div>
            <div class="component-actions"><MoveControls kind="component" index={i} length={draft.components.length} move={(direction) => moveComponent(i, direction)} remove={() => removeComponent(i)} /></div>
          </div>
          <Issue id={prefix} message={issues[prefix]} />
          <GroupEditor group={part} {prefix} {issues} {announce} changed={() => clearGroup(prefix)} />
        </section>
      {/each}
      <button class="sn-button sn-button--secondary add-button" id="add-component" type="button" disabled={draft.components.length >= limits.components} onclick={addComponent}><Icon name="plus" size={17} /> Add component</button>
    </section>

    <section class="sn-card app-stack editor-section" aria-labelledby="results-heading">
      <div class="editor-head"><h2 class="sn-title" id="results-heading">After cooking</h2><p class="sn-help">Leave a note for the next time you make it.</p></div>
      <div class="sn-field">
        <Rating label="Rating" fieldId="rating" clearable bind:value={() => Number(draft.rating) || 0, (score) => { draft.rating = String(score); delete issues.rating; }}
          invalid={!!issues.rating} describedby={issues.rating ? 'rating-issue' : undefined} />
        <Issue id="rating" message={issues.rating} />
      </div>
      <div class="sn-field">
        <label class="sn-label" for="results">Results <span class="field-note">optional</span></label>
        <textarea class="sn-control recipe-notes" id="results" bind:value={draft.results} rows="3" placeholder="How did it turn out? What would you change?" aria-invalid={!!issues.results} aria-describedby={issues.results ? 'results-issue' : undefined}></textarea>
        <Issue id="results" message={issues.results} />
      </div>
    </section>

    {#if version}
      <input type="hidden" name="latest" value={version.latest} />
      <input type="hidden" name="source" value={version.source} />
      <section class="sn-card app-stack editor-section" aria-labelledby="version-choice-title">
        <div class="editor-head">
          <h2 class="sn-title" id="version-choice-title">Save as a new version</h2>
          <p class="sn-help">Editing <strong>v{version.source}</strong>. This keeps the original snapshot. The new number follows <a href={`/recipes/${version.id}?version=${version.latest}`} target="_blank" rel="noreferrer">latest v{version.latest} (opens in a new tab)</a>.</p>
        </div>
        <fieldset class="sn-field">
          <legend class="sn-label">Version increment</legend>
          <div class="sn-choices version-options">
            <label class="sn-choice"><input class="sn-choice-control" type="radio" name="increment" value="minor" bind:group={increment} /><span>Minor <strong>v{nextVersion(version.latest, 'minor')}</strong></span></label>
            <label class="sn-choice"><input class="sn-choice-control" type="radio" name="increment" value="major" bind:group={increment} /><span>Major <strong>v{nextVersion(version.latest, 'major')}</strong></span></label>
          </div>
        </fieldset>
      </section>
    {/if}
  </div>

  <div class="app-line save-bar">
    <a class="sn-button sn-button--quiet" href={back} inert={!ready || saving}>Cancel</a>
    <button class="sn-button" type="submit" disabled={!ready || saving} aria-busy={saving}>
      {#if !saving}<Icon name="book" size={19} />{/if} {saving ? 'Saving…' : version ? `Save v${nextVersion(version.latest, increment)}` : 'Save recipe'}
    </button>
  </div>
</form>

<style>
  .editor-section { padding: clamp(var(--sn-space-4), 3vw, var(--sn-space-6)); }
  .editor-head { display: grid; gap: var(--sn-space-1); }
  .error-summary { margin-bottom: var(--sn-space-4); overflow-wrap: anywhere; }
  .error-summary h2 { margin-bottom: var(--sn-space-2); }
  .error-summary ul { margin: var(--sn-space-1) 0 0; padding-inline-start: var(--sn-space-4); }
  .error-summary a { display: inline-flex; align-items: center; min-height: var(--sn-target); }
  .field-note { color: var(--sn-muted); font: 500 var(--sn-type-caption)/1.2 var(--sn-font); margin-inline-start: var(--sn-space-1); }
  .basics-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(8rem, 11rem); gap: var(--sn-space-3); align-items: start; }
  .component-editor { padding: clamp(var(--sn-space-3), 2vw, var(--sn-space-4)); background: var(--sn-inset); border-radius: var(--sn-radius-field); }
  .component-editor-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: var(--sn-space-2); }
  .component-actions { padding-block-start: calc(var(--sn-type-small) * 1.5 + var(--sn-space-1)); }
  .add-button { justify-self: start; }
  .recipe-notes { field-sizing: content; max-height: 16rem; }
  .version-options { margin-top: var(--sn-space-1); }
  .save-bar { justify-content: flex-end; }
  @media (max-width: 30rem) {
    .component-editor-head { grid-template-columns: minmax(0, 1fr); }
    .component-actions { justify-self: end; padding: 0; }
  }
  @media (max-width: 23rem) {
    .basics-grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>

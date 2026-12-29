<script lang="ts">
  import { tick } from 'svelte';
  import { emptyIngredient, emptyStep, limits, type GroupDraft, type Issues } from '#lib/recipe.ts';
  import Icon from './Icon.svelte';
  import Issue from './Issue.svelte';
  import MoveControls from './MoveControls.svelte';

  let { group, prefix, issues, changed, announce }: {
    group: GroupDraft; prefix: string; issues: Issues; changed: () => void; announce: (message: string) => void;
  } = $props();

  async function focus(id: string) {
    await tick();
    document.getElementById(id)?.focus();
  }
  function addIngredient(index = group.ingredients.length) {
    if (group.ingredients.length >= limits.ingredients) return;
    changed();
    group.ingredients.splice(index, 0, emptyIngredient());
    void focus(`${prefix}-ingredient-${index}-amount`);
  }
  function addStep(index = group.steps.length) {
    if (group.steps.length >= limits.steps) return;
    changed();
    group.steps.splice(index, 0, emptyStep());
    void focus(`${prefix}-step-${index}`);
  }
  function move(kind: 'ingredient' | 'step', i: number, direction: -1 | 1) {
    changed();
    const list = kind === 'ingredient' ? group.ingredients : group.steps;
    const to = i + direction;
    if (to < 0 || to >= list.length) return;
    function reorder<T>(rows: T[]) { rows.splice(to, 0, ...rows.splice(i, 1)); }
    if (kind === 'ingredient') reorder(group.ingredients);
    else reorder(group.steps);
    void focus(`${prefix}-${kind}-${to}${kind === 'ingredient' ? '-name' : ''}`);
    announce(`Moved ${kind} ${i + 1} to position ${to + 1} of ${list.length}.`);
  }
  function remove(kind: 'ingredient' | 'step', i: number) {
    changed();
    const list = kind === 'ingredient' ? group.ingredients : group.steps;
    list.splice(i, 1);
    void focus(list.length ? `${prefix}-${kind}-${Math.min(i, list.length - 1)}${kind === 'ingredient' ? '-name' : ''}` : `${prefix}-add-${kind}`);
    announce(`Removed ${kind} ${i + 1}.`);
  }
</script>

<fieldset class="sn-field group-fields" id={`${prefix}-ingredients`} tabindex="-1">
  <legend class="sn-title">Ingredients</legend>
  <p class="sn-help" id={`${prefix}-ingredient-hint`}>Use decimals or fractions like <strong>1 1/2</strong> or <strong>½</strong>. Leave amount and unit blank for unmeasured ingredients.</p>
  <Issue id={`${prefix}-ingredients`} message={issues[`${prefix}-ingredients`]} />
  {#each group.ingredients as row, i (row)}
    {const key = $derived(`${prefix}-ingredient-${i}`)}
    <div class="editor-row ingredient-row">
      {#each [{ field: 'amount', label: 'Amount', sample: '1 1/2' }, { field: 'unit', label: 'Unit', sample: 'cups' }, { field: 'name', label: 'Ingredient', sample: 'Flour' }] as item (item.field)}
        {const field = $derived(item.field as 'amount' | 'unit' | 'name')}
        {const id = $derived(`${key}-${field}`)}
        <div class={`sn-field ingredient-${field}`}>
          <label class="sn-label" for={id}>{item.label}<span class="sn-visually-hidden"> {i + 1}</span></label>
          <input class={['sn-control', { 'sn-measure': field === 'amount' }]} {id} bind:value={row[field]} placeholder={item.sample} autocomplete="off"
            aria-invalid={!!issues[id]} aria-describedby={issues[id] ? `${id}-issue` : field === 'amount' ? `${prefix}-ingredient-hint` : undefined}
            onkeydown={(event) => {
              if (event.key !== 'Enter' || event.isComposing) return;
              event.preventDefault();
              if (field === 'amount') void focus(`${key}-unit`);
              else if (field === 'unit') void focus(`${key}-name`);
              else if (row.name.trim()) addIngredient(i + 1);
            }} />
          <Issue {id} message={issues[id]} />
        </div>
      {/each}
      <div class="row-actions">
        <MoveControls kind="ingredient" index={i} length={group.ingredients.length} move={(direction) => move('ingredient', i, direction)} remove={() => remove('ingredient', i)} />
      </div>
    </div>
  {/each}
  <button id={`${prefix}-add-ingredient`} class="sn-button sn-button--secondary add-button" type="button" disabled={group.ingredients.length >= limits.ingredients} onclick={() => addIngredient()}><Icon name="plus" size={17} /> Add ingredient</button>
</fieldset>

<fieldset class="sn-field group-fields" id={`${prefix}-steps`} tabindex="-1">
  <legend class="sn-title">Steps</legend>
  <Issue id={`${prefix}-steps`} message={issues[`${prefix}-steps`]} />
  {#each group.steps as row, i (row)}
    {const id = $derived(`${prefix}-step-${i}`)}
    <div class="editor-row step-row">
      <div class="sn-field">
        <label class="sn-label" for={id}>Step {i + 1}</label>
        <textarea class="sn-control" {id} bind:value={row.text} rows="2" placeholder="What happens next?"
          aria-invalid={!!issues[id]} aria-describedby={issues[id] ? `${id}-issue` : undefined}
          onkeydown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) {
              event.preventDefault();
              addStep(i + 1);
            }
          }}></textarea>
        <Issue {id} message={issues[id]} />
      </div>
      <div class="row-actions">
        <MoveControls kind="step" index={i} length={group.steps.length} move={(direction) => move('step', i, direction)} remove={() => remove('step', i)} />
      </div>
    </div>
  {/each}
  <button id={`${prefix}-add-step`} class="sn-button sn-button--secondary add-button" type="button" disabled={group.steps.length >= limits.steps} onclick={() => addStep()}><Icon name="plus" size={17} /> Add step</button>
</fieldset>

<style>
  .group-fields { gap: var(--sn-space-2); }
  .group-fields legend { margin-bottom: var(--sn-space-2); }
  .editor-row { display: grid; align-items: start; gap: var(--sn-space-2); padding-block: var(--sn-space-2); border-top: 1px solid var(--sn-line); }
  .ingredient-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 2.6fr) auto; }
  .step-row { grid-template-columns: minmax(0, 1fr) auto; }
  .step-row textarea { field-sizing: content; max-height: 12rem; }
  .row-actions { padding-block-start: calc(var(--sn-type-small) * 1.5 + var(--sn-space-1)); }
  .add-button { justify-self: start; }
  @media (max-width: 41rem) {
    .ingredient-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.7fr); }
    .ingredient-row .row-actions { grid-column: 1 / -1; justify-self: end; padding: 0; }
  }
  @media (max-width: 30rem) {
    .step-row { grid-template-columns: minmax(0, 1fr); }
    .step-row .row-actions { justify-self: end; padding: 0; }
  }
  @media (max-width: 23rem) {
    .ingredient-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .ingredient-name { grid-column: 1 / -1; }
  }
</style>

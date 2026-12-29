<script lang="ts">
  import { scaledAmount, type Ingredient, type Step } from '#lib/recipe.ts';
  let { ingredients, steps, base, servings }: { ingredients: Ingredient[]; steps: Step[]; base: number; servings: number } = $props();
</script>

<div class={['sn-recipe-body', { 'sn-recipe-body--split': ingredients.length > 0 && steps.length > 0 }]}>
  {#if ingredients.length}
    <div class="sn-recipe-pane">
      <h3 class="sn-title">Ingredients</h3>
      <div class="sn-ingredient sn-ingredient--flex sn-ingredient--key sn-eyebrow" aria-hidden="true"><span>Qty</span><span>Unit</span><span>Ingredient</span></div>
      <ul class="sn-ingredient-list" role="list">
        {#each ingredients as ingredient, i (i)}
          <li class="sn-ingredient sn-ingredient--flex"><span>{scaledAmount(ingredient, base, servings)}</span> <span>{ingredient.unit}</span> <span>{ingredient.name}</span></li>
        {/each}
      </ul>
    </div>
  {/if}
  {#if steps.length}
    <div class="sn-recipe-pane sn-tray sn-recipe-pane--tray">
      <h3 class="sn-title">Steps</h3>
      <!-- Keep readable step numbers as well as native ordered-list semantics. -->
      <ol class="sn-method" role="list">
        {#each steps as step, i (i)}<li><span>{i + 1}</span><p class="app-prose">{step.text}</p></li>{/each}
      </ol>
    </div>
  {/if}
</div>

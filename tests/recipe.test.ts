import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyDraft, parseAmount, readDraft, scaledAmount, validateDraft } from '#lib/recipe.ts';

test('parses common measurements and rejects ambiguous or nonpositive amounts', () => {
  for (const [input, expected] of [['1 1/2', 1.5], ['2½', 2.5], ['⅔', 2 / 3], ['.5', .5], [' 3 ⁄ 4 ', .75]] as const) {
    assert.equal(parseAmount(input), expected, input);
  }
  for (const bad of ['0', '-1', '1/0', '2 3/2', '1e3', '1/2 cup', '1-2', 'NaN']) assert.equal(parseAmount(bad), null, bad);
});

test('checks nested values on the server without discarding the submitted draft', () => {
  const draft = {
    ...emptyDraft(), servings: '0', rating: '3.25', title: ' ',
    ingredients: [{ name: '', unit: 'cups', amount: '1/0' }, { name: 'Salt', unit: '', amount: '' }],
    components: [{ name: '', ingredients: [], steps: [] }]
  };
  const decoded = readDraft(JSON.stringify(draft));
  assert.deepEqual(decoded, draft);
  assert.ok(decoded);
  assert.deepEqual(Object.keys(validateDraft(decoded).issues ?? {}).sort(), [
    'main-ingredient-0-amount', 'main-ingredient-0-name', 'part-0', 'part-0-name', 'rating', 'servings', 'title'
  ]);
  assert.equal(readDraft(JSON.stringify({ ...draft, title: 4 })), null);
});

test('round-trippable mixed, component-only and plain recipes keep measured units and unmeasured entries', () => {
  const base = emptyDraft();
  const root = [{ amount: '1 1/2', unit: 'cups', name: 'Flour' }, { amount: '', unit: '', name: 'Salt to taste' }];
  const components = [{ name: 'Glaze', ingredients: [{ amount: '1/3', unit: 'cup', name: 'Sugar' }], steps: [{ text: 'Stir.' }] }];
  for (const [ingredients, parts] of [[root, components], [[], components], [root, []]] as const) {
    const result = validateDraft({ ...base, ingredients: [...ingredients], components: [...parts], title: ' Dinner ', rating: '3.5' });
    assert.ok(result.recipe);
    const recipe = result.recipe;
    assert.equal(recipe.rating, 3.5);
    assert.equal(recipe.title, 'Dinner');
    assert.deepEqual(recipe.steps, []);
    if (ingredients.length) {
      assert.equal(scaledAmount(recipe.ingredients[0], 4, 6), '2 1/4');
      assert.equal(scaledAmount(recipe.ingredients[0], 4, 4), '1 1/2');
      assert.equal(recipe.ingredients[0].unit, 'cups');
      assert.equal(scaledAmount(recipe.ingredients[1], 4, 6), '');
      assert.equal(recipe.ingredients[1].name, 'Salt to taste');
    }
    if (parts.length) assert.equal(scaledAmount(recipe.components[0].ingredients[0], 4, 6), '1/2');
  }
});

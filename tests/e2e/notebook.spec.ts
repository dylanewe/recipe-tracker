import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './fixture.ts';

async function createSimple(page: Page, title: string, component = false) {
  await page.goto('/recipes/new');
  await page.getByLabel(/Recipe title/).fill(title);
  if (component) {
    await page.getByRole('button', { name: 'Add component' }).click();
    await page.getByLabel('Component 1 name').fill('Dill sauce');
    await page.getByRole('region', { name: 'Component 1' }).getByRole('textbox', { name: 'Step 1', exact: true }).fill('Stir in the dill.');
  } else {
    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Stir well.');
  }
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  return new URL(page.url()).pathname;
}

async function noAccessibilityViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }))).toEqual([]);
}

async function noHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth)
  );
}

function ingredient(page: Page, name: string) {
  return page.getByRole('listitem').filter({ has: page.getByText(name, { exact: true }) });
}

async function pasteText(page: Page, field: Locator, value: string) {
  await field.selectText();
  await page.keyboard.insertText(value);
}

function navigationDialogs(page: Page) {
  const seen: string[] = [];
  let leave = false;
  page.on('dialog', async (dialog) => {
    seen.push(dialog.type());
    if (leave) await dialog.accept();
    else await dialog.dismiss();
  });
  return { seen, allowLeaving: () => { leave = true; } };
}

async function holdResponse(page: Page, method: string, pathname: string) {
  const held = Promise.withResolvers<number>();
  const release = Promise.withResolvers<void>();
  await page.route((url) => url.pathname === pathname, async (route) => {
    if (route.request().method() !== method) return route.fallback();
    const response = await route.fetch();
    held.resolve(response.status());
    await release.promise;
    await route.fulfill({ response });
  });
  return { held: held.promise, release: () => release.resolve() };
}

test('fills and rearranges a mixed recipe, retains invalid input, persists and scales in the selected theme', async ({ page }, info) => {
  const phone = info.project.name.startsWith('phone');
  const dark = info.project.name.endsWith('dark');
  const activate = (locator: Locator) => phone ? locator.tap() : locator.click();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Start with something you love to cook.' })).toBeVisible();
  const theme = page.getByRole('button', { name: 'Dark mode', exact: true });
  const themeLabel = theme.getByText('Dark mode', { exact: true });
  const originalColor = dark ? 'rgb(21, 28, 33)' : 'rgb(238, 244, 244)';
  const shell = page.locator('.sn-system');
  await expect(shell).toHaveCSS('background-color', originalColor);
  await expect(theme).toHaveAttribute('aria-pressed', String(dark));
  await expect(themeLabel).toBeVisible();
  await activate(theme);
  await page.reload();
  await expect(theme).toHaveAttribute('aria-pressed', String(!dark));
  await expect(themeLabel).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', dark ? 'light' : 'dark');
  await activate(theme);
  await expect(shell).toHaveCSS('background-color', originalColor);
  await noAccessibilityViolations(page);
  await activate(page.getByRole('link', { name: 'New recipe' }));
  const main = page.getByRole('region', { name: 'Main recipe' });
  await expect(main).toHaveClass(/\bsn-card\b/);
  await expect(main.getByRole('textbox', { name: 'Ingredient 1', exact: true })).toHaveClass(/\bsn-control\b/);
  await page.getByLabel(/Description/).fill('A Sunday supper.');
  await main.getByRole('textbox', { name: 'Amount 1', exact: true }).fill('1/0');
  await main.getByRole('textbox', { name: 'Amount 1', exact: true }).press('Enter');
  await expect(main.getByRole('textbox', { name: 'Unit 1', exact: true })).toBeFocused();
  await page.keyboard.type('cups');
  await page.keyboard.press('Enter');
  await expect(main.getByRole('textbox', { name: 'Ingredient 1', exact: true })).toBeFocused();
  expect(await main.getByRole('textbox', { name: 'Ingredient 1', exact: true }).evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  await page.keyboard.type('Flour');
  await page.keyboard.press('Enter');
  await expect(main.getByRole('textbox', { name: 'Amount 2', exact: true })).toBeFocused();
  await main.getByRole('textbox', { name: 'Ingredient 2', exact: true }).fill('Salt to taste');
  await activate(main.getByRole('button', { name: 'Move ingredient 2 up' }));
  await expect(main.getByRole('textbox', { name: 'Ingredient 1', exact: true })).toHaveValue('Salt to taste');
  await expect(main.getByRole('textbox', { name: 'Ingredient 1', exact: true })).toBeFocused();
  await expect(page.locator('[aria-live="polite"]').filter({ hasText: 'Moved ingredient 2 to position 1 of 2.' })).toBeAttached();
  await activate(main.getByRole('button', { name: 'Add ingredient' }));
  await main.getByRole('textbox', { name: 'Ingredient 3', exact: true }).fill('Discarded');
  await activate(main.getByRole('button', { name: 'Remove ingredient 3' }));
  await expect(main.getByRole('textbox', { name: 'Ingredient 3', exact: true })).toHaveCount(0);
  await main.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Mix the flour.');
  await main.getByRole('textbox', { name: 'Step 1', exact: true }).press('Control+Enter');
  await expect(main.getByRole('textbox', { name: 'Step 2', exact: true })).toBeFocused();
  await main.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Set out the bowls.');
  await activate(main.getByRole('button', { name: 'Move step 2 up' }));
  await activate(main.getByRole('button', { name: 'Add step' }));
  await main.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Discarded.');
  await activate(main.getByRole('button', { name: 'Remove step 3' }));

  await activate(page.getByRole('button', { name: 'Add component' }));
  await expect(page.getByLabel('Component 1 name')).toBeFocused();
  await page.getByLabel('Component 1 name').fill('Mash');
  const mash = page.getByRole('region', { name: 'Component 1' });
  await mash.getByRole('textbox', { name: 'Amount 1', exact: true }).fill('⅓');
  await mash.getByRole('textbox', { name: 'Unit 1', exact: true }).fill('cup');
  await mash.getByRole('textbox', { name: 'Ingredient 1', exact: true }).fill('Milk');
  await activate(mash.getByRole('button', { name: 'Add ingredient' }));
  await mash.getByRole('textbox', { name: 'Ingredient 2', exact: true }).fill('Pepper to taste');
  await mash.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Mash until smooth.');
  await activate(mash.getByRole('button', { name: 'Add step' }));
  await mash.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Season to taste.');
  await activate(page.getByRole('button', { name: 'Add component' }));
  await page.getByLabel('Component 2 name').fill('Sauce');
  await page.getByRole('region', { name: 'Component 2' }).getByRole('textbox', { name: 'Step 1', exact: true }).fill('Simmer gently.');
  await activate(page.getByRole('button', { name: 'Move component 2 up' }));
  await expect(page.getByLabel('Component 1 name')).toHaveValue('Sauce');
  await expect(page.getByLabel('Component 2 name')).toHaveValue('Mash');
  await activate(page.getByRole('button', { name: 'Add component' }));
  await activate(page.getByRole('button', { name: 'Remove component 3' }));
  await expect(page.getByLabel('Component 3 name')).toHaveCount(0);
  const rating = page.getByRole('group', { name: 'Rating', exact: true });
  await expect(rating).toHaveClass(/\bsn-rating\b/);
  const half = rating.getByRole('radio', { name: '3.5 stars', exact: true });
  if (phone) {
    await activate(half.locator('+ label'));
  } else {
    await half.focus();
    await page.keyboard.press('Space');
  }
  await expect(half).toBeChecked();
  const clearRating = rating.getByRole('button', { name: 'Clear rating' });
  await activate(clearRating);
  await expect(half).not.toBeChecked();
  await expect(rating.getByText('Not rated')).toBeVisible();
  await activate(half.locator('+ label'));
  await expect(half).toBeChecked();
  await page.getByLabel(/Results/).fill('Soft and savory.\nAdd more dill next time.');
  await noHorizontalOverflow(page);
  await noAccessibilityViolations(page);
  const invalid = page.waitForResponse((response) => response.request().method() === 'POST');
  await activate(page.getByRole('button', { name: 'Save recipe' }));
  expect((await invalid).status()).toBe(422);
  const errors = page.getByRole('region', { name: 'Recipe could not be saved' });
  await expect(errors).toBeFocused();
  await expect(errors).toHaveClass(/\bsn-feedback--error\b/);
  const dialogs = navigationDialogs(page);
  await activate(errors.getByRole('link', { name: 'Give your recipe a title.' }));
  await expect(page.getByLabel(/Recipe title/)).toBeFocused();
  await expect(errors.getByRole('link', { name: /Use a positive amount/ })).toBeVisible();
  expect(dialogs.seen).toEqual([]);
  await activate(page.getByRole('link', { name: 'Supper Notes recipe box' }));
  await expect.poll(() => dialogs.seen).toEqual(['confirm']);
  await expect(page).toHaveURL('/recipes/new#title');
  await expect(errors).toBeVisible();
  await expect(page.getByLabel(/Description/)).toHaveValue('A Sunday supper.');
  await expect(page.getByLabel(/Results/)).toHaveValue('Soft and savory.\nAdd more dill next time.');
  await expect(main.getByRole('textbox', { name: 'Amount 2', exact: true })).toHaveValue('1/0');
  await expect(main.getByRole('textbox', { name: 'Ingredient 1', exact: true })).toHaveValue('Salt to taste');
  await expect(main.getByRole('textbox', { name: 'Ingredient 2', exact: true })).toHaveValue('Flour');
  await expect(main.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Set out the bowls.');
  await expect(main.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue('Mix the flour.');
  await expect(page.getByLabel('Component 1 name')).toHaveValue('Sauce');
  await expect(page.getByLabel('Component 2 name')).toHaveValue('Mash');
  const reorderedMash = page.getByRole('region', { name: 'Component 2' });
  await expect(reorderedMash.getByRole('textbox', { name: 'Amount 1', exact: true })).toHaveValue('⅓');
  await expect(reorderedMash.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Mash until smooth.');
  await expect(half).toBeChecked();
  await page.getByLabel(/Recipe title/).fill('Swedish supper');
  await main.getByRole('textbox', { name: 'Amount 2', exact: true }).fill('1 1/2');
  await activate(page.getByRole('button', { name: 'Save recipe' }));
  await expect(page.getByRole('heading', { name: 'Swedish supper' })).toBeVisible();
  expect(dialogs.seen).toEqual(['confirm']);
  await expect(page.getByRole('img', { name: '3.5 out of 5 stars' })).toBeVisible();
  await expect(page.getByText('Soft and savory. Add more dill next time.')).toBeVisible();
  const mainCook = page.getByRole('region', { name: 'Main recipe', exact: true });
  const sauceCook = page.getByRole('region', { name: 'Sauce', exact: true });
  const mashCook = page.getByRole('region', { name: 'Mash', exact: true });
  // Playwright can infer native roles even when Safari may drop them for markerless lists.
  const cookLists = page.locator('.sn-recipe-body :is(ul, ol)');
  await expect(cookLists).toHaveCount(5);
  await expect(mainCook.locator('.sn-tray').getByRole('list')).toHaveClass(/\bsn-method\b/);
  await expect(ingredient(page, 'Flour')).toHaveClass(/\bsn-ingredient\b/);
  for (const list of await cookLists.all()) {
    await expect(list).toHaveAttribute('role', 'list');
  }
  await expect(mainCook.getByRole('list').and(page.locator('ul'))).toMatchAriaSnapshot(`
    - list:
      - listitem: Salt to taste
      - listitem: 1 1/2 cups Flour
  `);
  await expect(mainCook.getByRole('list').and(page.locator('ol'))).toMatchAriaSnapshot(`
    - list:
      - /children: deep-equal
      - listitem:
        - text: "1"
        - paragraph: Set out the bowls.
      - listitem:
        - text: "2"
        - paragraph: Mix the flour.
  `);
  await expect(mashCook.getByRole('list').and(page.locator('ul'))).toMatchAriaSnapshot(`
    - list:
      - listitem: ⅓ cup Milk
      - listitem: Pepper to taste
  `);
  await expect(mashCook.getByRole('list').and(page.locator('ol'))).toMatchAriaSnapshot(`
    - list:
      - /children: deep-equal
      - listitem:
        - text: "1"
        - paragraph: Mash until smooth.
      - listitem:
        - text: "2"
        - paragraph: Season to taste.
  `);
  await expect(sauceCook.getByRole('list').and(page.locator('ol'))).toMatchAriaSnapshot(`
    - list:
      - /children: deep-equal
      - listitem:
        - text: "1"
        - paragraph: Simmer gently.
  `);
  await noAccessibilityViolations(page);
  await noHorizontalOverflow(page);
  const servings = page.getByLabel('Servings to cook');
  await servings.fill('6');
  await expect(servings).toHaveClass(/\bsn-stepper-input\b/);
  await expect(ingredient(page, 'Flour')).toHaveText('2 1/4 cups Flour');
  await expect(ingredient(page, 'Milk')).toHaveText('1/2 cup Milk');
  await expect(page.getByRole('listitem').filter({ has: page.getByText('Salt to taste', { exact: true }) })).toHaveText('Salt to taste');
  await expect(page.getByRole('listitem').filter({ has: page.getByText('Pepper to taste', { exact: true }) })).toHaveText('Pepper to taste');
  await activate(page.getByRole('button', { name: 'Reset' }));
  await expect(servings).toHaveValue('4');
  await expect(ingredient(page, 'Flour')).toHaveText('1 1/2 cups Flour');
  await servings.fill('8');
  await expect(ingredient(page, 'Flour')).toHaveText('3 cups Flour');
  await page.reload();
  await expect(ingredient(page, 'Milk')).toHaveText('⅓ cup Milk');
  await page.getByRole('link', { name: 'Recipe box', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.reload();
  const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Swedish supper' }) });
  await expect(card).toHaveClass(/\bsn-card\b/);
  await expect(card).toContainText('Serves 4 · 2 components');
  await expect(card.locator('.sn-badge--version')).toHaveText('v1.0');
  await expect(card.getByRole('img', { name: '3.5 out of 5 stars' })).toBeVisible();
  await card.getByRole('link', { name: 'Swedish supper' }).click();
  await expect(ingredient(page, 'Flour')).toHaveText('1 1/2 cups Flour');
});

test('allows clean and reverted exits, and guards browser history and reload while a create draft is dirty', async ({ page }) => {
  const dialogs = navigationDialogs(page);
  await page.goto('/');
  const newRecipe = page.getByRole('link', { name: 'New recipe' });
  const title = page.getByLabel(/Recipe title/);
  await newRecipe.click();
  await title.fill('Temporary title');
  await title.fill('');
  await page.getByRole('link', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL('/');
  expect(dialogs.seen).toEqual([]);

  await page.evaluate(() => history.back());
  await title.fill('Unfinished supper');
  for (const direction of ['forward', 'back'] as const) {
    await page.evaluate((direction) => history[direction](), direction);
    await expect.poll(() => dialogs.seen).toEqual(direction === 'forward' ? ['confirm'] : ['confirm', 'confirm']);
    await expect(page).toHaveURL('/recipes/new');
    await expect(title).toHaveValue('Unfinished supper');
  }

  await page.evaluate(() => setTimeout(() => location.reload(), 0));
  await expect.poll(() => dialogs.seen).toEqual(['confirm', 'confirm', 'beforeunload']);
  await expect(page).toHaveURL('/recipes/new');
  await expect(title).toHaveValue('Unfinished supper');

  dialogs.allowLeaving();
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL('/');
  await expect(newRecipe).toBeVisible();
  expect(dialogs.seen).toEqual(['confirm', 'confirm', 'beforeunload', 'confirm']);
  await page.evaluate(() => history.forward());
  await expect(title).toHaveValue('');
  await title.fill('Another draft');
  await page.evaluate(() => setTimeout(() => location.reload(), 0));
  await expect(title).toHaveValue('');
  expect(dialogs.seen).toEqual(['confirm', 'confirm', 'beforeunload', 'confirm', 'beforeunload']);
});

test('guards Back from a historical edit, including version choice and failed validation', async ({ page }) => {
  const recipe = await createSimple(page, 'Lemon potatoes');
  const dialogs = navigationDialogs(page);
  await page.getByRole('link', { name: 'Edit v1.0' }).click();
  await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Roast until golden.');
  await page.getByRole('button', { name: 'Save v1.1' }).click();
  await expect(page).toHaveURL(`${recipe}?version=1.1`);
  expect(dialogs.seen).toEqual([]);

  const historical = `${recipe}?version=1.0`;
  await page.getByRole('link', { name: 'v1.0', exact: true }).click();
  const edit = page.getByRole('link', { name: 'Edit v1.0' });
  const back = page.getByRole('link', { name: 'Back to v1.0' });
  await edit.click();
  await back.click();
  await expect(page).toHaveURL(historical);
  expect(dialogs.seen).toEqual([]);

  await edit.click();
  const major = page.getByRole('radio', { name: 'Major v2.0' });
  await major.check();
  await back.click();
  await expect.poll(() => dialogs.seen).toEqual(['confirm']);
  await expect(page).toHaveURL(`${recipe}/edit?version=1.0`);
  await expect(major).toBeChecked();

  const servings = page.getByLabel(/Base servings/);
  await servings.fill('0');
  await page.getByRole('button', { name: 'Add step' }).click();
  await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Peel the potatoes.');
  await page.getByRole('button', { name: 'Move step 2 up' }).click();
  const validation = await holdResponse(page, 'POST', `${recipe}/edit`);
  try {
    await page.getByRole('button', { name: 'Save v2.0' }).click();
    expect(await validation.held).toBe(422);
    await back.click();
    await expect.poll(() => dialogs.seen).toEqual(['confirm', 'confirm']);
  } finally {
    validation.release();
  }
  await expect(page.getByRole('region', { name: 'Recipe could not be saved' })).toBeFocused();
  await back.click();
  await expect.poll(() => dialogs.seen).toEqual(['confirm', 'confirm', 'confirm']);
  await expect(page).toHaveURL(`${recipe}/edit?version=1.0`);
  await expect(major).toBeChecked();
  await expect(servings).toHaveValue('0');
  await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Peel the potatoes.');
  await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue('Stir well.');

  dialogs.allowLeaving();
  await back.click();
  await expect(page).toHaveURL(historical);
  await expect(page.getByText('Stir well.')).toBeVisible();
  expect(dialogs.seen).toEqual(['confirm', 'confirm', 'confirm', 'confirm']);
});

test('a save conflict applies in place after canceling browser Back, even before the URL is restored', async ({ page, context }) => {
  const recipe = await createSimple(page, 'Lemon potatoes');
  const detail = page.url();
  const editor = `${recipe}/edit?version=1.0`;
  await page.getByRole('link', { name: 'Edit v1.0' }).click();
  await expect(page).toHaveURL(editor);
  const title = page.getByLabel(/Recipe title/);
  await title.fill('Crispy lemon potatoes');
  await page.getByRole('button', { name: 'Add step' }).click();
  const firstStep = page.getByRole('textbox', { name: 'Step 1', exact: true });
  const secondStep = page.getByRole('textbox', { name: 'Step 2', exact: true });
  await secondStep.fill('Peel the potatoes.');
  await page.getByRole('button', { name: 'Move step 2 up' }).click();

  const other = await context.newPage();
  await other.goto(editor);
  await other.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Roast until golden.');
  await other.getByRole('button', { name: 'Save v1.1' }).click();
  await expect(other).toHaveURL(`${recipe}?version=1.1`);
  await other.close();

  const dialogs = navigationDialogs(page);
  // Use real Back, but defer SvelteKit's compensating traversal to make the race deterministic.
  const rollback = await page.evaluateHandle(() => {
    const go = history.go;
    const blocked = Promise.withResolvers<number>();
    let delta: number | undefined;
    history.go = (offset) => {
      delta = offset;
      blocked.resolve(offset ?? 0);
    };
    return {
      blocked: blocked.promise,
      restore() {
        history.go = go;
        if (delta !== undefined) go.call(history, delta);
      }
    };
  });
  const conflict = await holdResponse(page, 'POST', `${recipe}/edit`);
  try {
    await page.getByRole('button', { name: 'Save v1.1' }).click();
    expect(await conflict.held).toBe(409);
    await page.evaluate(() => history.back());
    expect(await rollback.evaluate(({ blocked }) => blocked)).toBe(1);
    await expect(page).toHaveURL(detail);
    expect(dialogs.seen).toEqual(['confirm']);

    conflict.release();
    await expect(page.getByRole('status')).toBeEmpty();
    expect(dialogs.seen).toEqual(['confirm']);
    const errors = page.getByRole('region', { name: 'Recipe could not be saved' });
    await expect(errors).toBeFocused();
    await expect(errors).toContainText('A newer version was saved before yours.');
    await expect(page.getByRole('button', { name: 'Save v1.2' })).toBeVisible();
    await expect(page).toHaveURL(detail);
  } finally {
    conflict.release();
    await rollback.evaluate((gate) => gate.restore());
    await rollback.dispose();
  }
  await expect(page).toHaveURL(editor);
  await expect(title).toHaveValue('Crispy lemon potatoes');
  await expect(firstStep).toHaveValue('Peel the potatoes.');
  await expect(secondStep).toHaveValue('Stir well.');
  await page.getByRole('button', { name: 'Save v1.2' }).click();
  await expect(page).toHaveURL(`${recipe}?version=1.2`);
  await expect(page.getByRole('heading', { name: 'Crispy lemon potatoes' })).toBeVisible();
  expect(dialogs.seen).toEqual(['confirm']);
});

test('a late save redirect does not pull the cook back after leaving for the recipe box', async ({ page }) => {
  await page.goto('/recipes/new');
  const dialogs = navigationDialogs(page);
  dialogs.allowLeaving();
  const title = 'Save already sent';
  await page.getByLabel(/Recipe title/).fill(title);
  await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Stir well.');
  const save = await holdResponse(page, 'POST', '/recipes/new');
  const response = page.waitForResponse((res) => res.request().method() === 'POST');
  let posts = 0;
  page.on('request', (request) => { if (request.method() === 'POST') posts += 1; });
  try {
    await page.getByRole('button', { name: 'Save recipe' }).click();
    expect(await save.held).toBe(200);
    const saving = page.getByRole('button', { name: 'Saving…' });
    await expect(saving).toBeDisabled();
    await expect(saving).toHaveAttribute('aria-busy', 'true');
    await saving.evaluate((button: HTMLButtonElement) => button.form?.requestSubmit());
    await page.getByRole('link', { name: 'Supper Notes recipe box' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('link', { name: title })).toBeVisible();
    expect(dialogs.seen).toEqual(['confirm']);
  } finally {
    save.release();
  }
  expect(await (await response).json()).toMatchObject({ type: 'redirect', status: 303 });
  // Let the late response reach the router; it must not start another navigation.
  await expect(page.waitForURL((url) => url.pathname !== '/', { timeout: 1500 })).rejects.toThrow('Timeout');
  await expect(page.getByRole('link', { name: title })).toHaveCount(1);
  expect(posts).toBe(1);
});

test('a late validation result is ignored while the confirmed Back navigation is loading', async ({ page }) => {
  const recipe = await createSimple(page, 'Lemon potatoes');
  await page.getByRole('link', { name: 'Edit v1.0' }).click();
  const dialogs = navigationDialogs(page);
  dialogs.allowLeaving();
  await page.getByLabel(/Base servings/).fill('0');
  const validation = await holdResponse(page, 'POST', `${recipe}/edit`);
  const departure = await holdResponse(page, 'GET', `${recipe}/__data.json`);
  const status = page.getByRole('status');
  try {
    await page.getByRole('button', { name: 'Save v1.1' }).click();
    expect(await validation.held).toBe(422);
    await expect(status).toHaveText('Saving recipe…');
    // Activate via keyboard so the destination isn't fetched by hover before navigation.
    await page.getByRole('link', { name: 'Back to v1.0' }).press('Enter');
    await expect.poll(() => dialogs.seen).toEqual(['confirm']);
    expect(await departure.held).toBe(200);
    validation.release();
    await expect(status).toBeEmpty();
    await expect(page).toHaveURL(`${recipe}/edit?version=1.0`);
    await expect(page.getByRole('region', { name: 'Recipe could not be saved' })).toHaveCount(0);
  } finally {
    validation.release();
    departure.release();
  }
  await expect(page).toHaveURL(`${recipe}?version=1.0`);
  await expect(page.getByText('Stir well.')).toBeVisible();
});

test('rejects pasted text over the limits without clipping or saving it', async ({ page, context }) => {
  await page.goto('/recipes/new');
  await page.getByRole('button', { name: 'Add component' }).click();
  const main = page.getByRole('region', { name: 'Main recipe', exact: true });
  const component = page.getByRole('region', { name: 'Component 1', exact: true });
  const fields = [
    { field: page.getByLabel(/Recipe title/), limit: 100, label: 'Title', tail: 'with potatoes' },
    { field: page.getByLabel(/Description/), limit: 600, label: 'Description', tail: 'Serve at room temperature.' },
    { field: main.getByRole('textbox', { name: 'Amount 1', exact: true }), limit: 24, label: 'Amount', tail: '1/2' },
    { field: main.getByRole('textbox', { name: 'Unit 1', exact: true }), limit: 32, label: 'Unit', tail: 'tablespoons' },
    { field: main.getByRole('textbox', { name: 'Ingredient 1', exact: true }), limit: 120, label: 'Ingredient name', tail: 'unsalted' },
    { field: main.getByRole('textbox', { name: 'Step 1', exact: true }), limit: 500, label: 'Step', tail: 'Turn off the oven.' },
    { field: page.getByLabel('Component 1 name'), limit: 80, label: 'Component name', tail: 'sauce' },
    { field: component.getByRole('textbox', { name: 'Step 1', exact: true }), limit: 500, label: 'Step', tail: 'Set the sauce aside.' },
    { field: page.getByLabel(/Results/), limit: 1600, label: 'Results', tail: 'Double the dill next time.' }
  ].map(({ tail, ...entry }) => ({ ...entry, value: `${'x'.repeat(entry.limit)} ${tail}` }));
  for (const { field, value } of fields) await pasteText(page, field, value);

  const response = page.waitForResponse((res) => res.request().method() === 'POST');
  await page.getByRole('button', { name: 'Save recipe' }).click();
  expect((await response).status()).toBe(422);
  const errors = page.getByRole('region', { name: 'Recipe could not be saved' });
  await expect(errors).toBeFocused();
  for (const { field, limit, label, value } of fields) {
    await expect(field).toHaveValue(value);
    await expect(field).toHaveAccessibleDescription(`${label} must be ${limit} characters or fewer.`);
  }
  const dashboard = await context.newPage();
  await dashboard.goto('/');
  await expect(dashboard.getByRole('heading', { name: 'Start with something you love to cook.' })).toBeVisible();
});

test('rejects an out-of-range pasted serving count instead of using a shortened count', async ({ page, context }) => {
  await page.goto('/recipes/new');
  await page.getByLabel(/Recipe title/).fill('Servings for supper');
  await page.getByRole('textbox', { name: 'Amount 1', exact: true }).fill('2');
  await page.getByRole('textbox', { name: 'Unit 1', exact: true }).fill('cups');
  await page.getByRole('textbox', { name: 'Ingredient 1', exact: true }).fill('Flour');
  const baseline = page.getByLabel(/Base servings/);
  const save = page.getByRole('button', { name: 'Save recipe' });
  await pasteText(page, baseline, '10001');
  const response = page.waitForResponse((res) => res.request().method() === 'POST');
  await save.click();
  expect((await response).status()).toBe(422);
  await expect(page).toHaveURL('/recipes/new');
  await expect(baseline).toHaveValue('10001');
  await expect(baseline).toHaveAccessibleDescription('Enter a whole number from 1 to 1000.');
  const dashboard = await context.newPage();
  await dashboard.goto('/');
  await expect(dashboard.getByRole('heading', { name: 'Start with something you love to cook.' })).toBeVisible();
  await dashboard.close();

  await baseline.fill('4');
  await save.click();
  await expect(page.getByRole('heading', { name: 'Servings for supper' })).toBeVisible();
  const servings = page.getByLabel('Servings to cook');
  await expect(servings).toHaveValue('4');
  await servings.fill('8');
  await expect(ingredient(page, 'Flour')).toHaveText('4 cups Flour');
  await servings.fill('1000');
  await expect(ingredient(page, 'Flour')).toHaveText('500 cups Flour');
  await expect(page.getByRole('button', { name: 'Increase servings' })).toBeDisabled();
  await servings.fill('1');
  await expect(ingredient(page, 'Flour')).toHaveText('1/2 cups Flour');
  await expect(page.getByRole('button', { name: 'Decrease servings' })).toBeDisabled();
  await servings.fill('');
  await expect(servings).toHaveValue('');
  await expect(ingredient(page, 'Flour')).toHaveText('2 cups Flour');
  await expect(servings).toHaveAttribute('aria-invalid', 'false');
  await pasteText(page, servings, '10001');
  await expect(servings).toHaveValue('10001');
  await expect(servings).toHaveAccessibleDescription('Enter a whole number from 1 to 1000 to scale. Showing original amounts.');
  await expect(ingredient(page, 'Flour')).toHaveText('2 cups Flour');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(servings).toHaveValue('4');
  await expect(servings).toHaveAttribute('aria-invalid', 'false');
});

for (const mode of ['create', 'edit'] as const) {
  test(`retains the ${mode} draft across a MongoDB outage and saves it on retry`, async ({ page, mongo }) => {
    const editing = mode === 'edit';
    const recipe = editing ? await createSimple(page, 'Before the outage') : '/recipes/new';
    const editor = editing ? `${recipe}/edit?version=1.0` : recipe;
    await page.goto(editor);
    const title = page.getByLabel(/Recipe title/);
    const step = page.getByRole('textbox', { name: 'Step 1', exact: true });
    const save = page.getByRole('button', { name: editing ? 'Save v2.0' : 'Save recipe' });
    if (editing) await page.getByRole('radio', { name: 'Major v2.0' }).check();
    await title.fill('Saved after the outage');
    await step.fill('Finish with a squeeze of lemon.');

    await mongo.stop({ doCleanup: false });
    const response = page.waitForResponse((res) => res.request().method() === 'POST');
    await save.click();
    expect((await response).status()).toBe(503);
    const errors = page.getByRole('region', { name: 'Recipe could not be saved' });
    await expect(errors).toBeFocused();
    await expect(errors.getByText(/Check that MongoDB is running, then try again/)).toBeVisible();
    await expect(page).toHaveURL(editor);
    await expect(title).toHaveValue('Saved after the outage');
    await expect(step).toHaveValue('Finish with a squeeze of lemon.');
    if (editing) await expect(page.getByRole('radio', { name: 'Major v2.0' })).toBeChecked();

    await mongo.start(true);
    await save.click();
    await expect(page.getByRole('heading', { name: 'Saved after the outage' })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Finish with a squeeze of lemon.')).toBeVisible();
    const versions = page.getByRole('navigation', { name: 'Recipe versions' });
    await expect(versions.getByRole('link')).toHaveCount(editing ? 2 : 1);
    if (editing) {
      await versions.getByRole('link', { name: 'v1.0', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Before the outage' })).toBeVisible();
      await expect(page.getByText('Stir well.')).toBeVisible();
    } else {
      await page.goto('/');
      await expect(page.getByRole('link', { name: 'Saved after the outage' })).toHaveCount(1);
    }
  });
}

test('plain and component-only recipes, immutable history, pinned defaults, and simultaneous saves', async ({ page, context }) => {
  const plain = await createSimple(page, 'Weeknight pasta');
  await expect(page.getByRole('region', { name: 'Main recipe' }).getByRole('list').and(page.locator('ol'))).toMatchAriaSnapshot(`
    - list:
      - listitem:
        - text: "1"
        - paragraph: Stir well.
  `);
  const components = await createSimple(page, 'Sauce collection', true);
  await expect(page.getByRole('heading', { name: 'Main recipe' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dill sauce' })).toBeVisible();
  await page.goto(plain);
  const versions = page.getByRole('navigation', { name: 'Recipe versions' });
  await expect(versions.getByRole('link')).toHaveCount(1);
  await page.getByRole('link', { name: 'Edit v1.0' }).click();
  await expect(page.getByRole('radio', { name: 'Minor v1.1' })).toBeChecked();
  await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Stir with butter.');
  await page.getByRole('button', { name: 'Save v1.1' }).click();
  await expect(page.getByText('Stir with butter.')).toBeVisible();
  await page.getByRole('link', { name: 'Edit v1.1' }).click();
  await page.getByRole('radio', { name: 'Major v2.0' }).check();
  await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Toast the butter first.');
  await page.getByRole('button', { name: 'Save v2.0' }).click();
  await expect(page.getByText('Toast the butter first.')).toBeVisible();
  await versions.getByRole('link', { name: 'v1.0', exact: true }).click();
  await expect(page.getByText('Stir well.')).toBeVisible();
  await page.getByRole('button', { name: 'Pin as favorite' }).click();
  await expect(page.getByText('Favorite v1.0 opens by default.')).toBeVisible();
  await expect(versions.getByRole('link')).toHaveCount(3);
  await expect(versions.locator('[aria-current="page"]')).toHaveText('v1.0 Favorite');
  await expect(page.locator('main').getByRole('textbox')).toHaveCount(1); // Only the scaler is editable.
  const dashboard = await context.newPage();
  await dashboard.goto('/');
  const pinnedCard = dashboard.getByRole('listitem').filter({ has: dashboard.getByRole('link', { name: 'Weeknight pasta' }) });
  await expect(pinnedCard.locator('.sn-badge--success')).toHaveText('Favorite');
  await expect(pinnedCard.locator('.sn-badge--version')).toHaveText('v1.0');
  await expect(pinnedCard).toContainText('Not rated');
  await dashboard.close();
  await page.getByRole('link', { name: 'Edit v1.0' }).click();
  await expect(page.getByText('Starting from v1.0 of Weeknight pasta.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Stir well.');
  await expect(page.getByRole('radio', { name: 'Minor v2.1' })).toBeChecked();
  await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Stir with a wooden spoon.');
  await page.getByRole('button', { name: 'Save v2.1' }).click();
  await expect(page.getByText('Stir with a wooden spoon.')).toBeVisible();
  await page.goto(plain);
  await expect(page.getByText('Stir well.')).toBeVisible();
  await page.getByRole('link', { name: 'Go to latest v2.1' }).click();
  await expect(page.getByText('Stir with a wooden spoon.')).toBeVisible();
  await versions.getByRole('link', { name: 'v1.1', exact: true }).click();
  await page.getByRole('button', { name: 'Make this the favorite' }).click();
  await expect(page.getByText('Favorite v1.1 opens by default.')).toBeVisible();
  await expect(page.getByText('Stir with butter.')).toBeVisible();
  await page.getByRole('button', { name: 'Unpin v1.1' }).click();
  await expect(page.getByText('The latest version opens by default.')).toBeVisible();
  await expect(versions.getByRole('link')).toHaveCount(4);
  await expect(page.getByText('Stir with a wooden spoon.')).toBeVisible();
  const foreignPin = await page.request.post(`${components}?/pin`, {
    form: { version: '2.1' }, headers: { Origin: new URL(page.url()).origin }
  });
  expect(foreignPin.status()).toBe(404);

  const second = await context.newPage();
  const edit = `${plain}/edit?version=2.1`;
  const pages = [page, second];
  const attempts = ['Add lemon.', 'Add sage.'];
  await Promise.all(pages.map(async (tab, i) => {
    await tab.goto(edit);
    await tab.getByRole('textbox', { name: 'Step 1', exact: true }).fill(attempts[i]);
  }));
  const statuses = await Promise.all(pages.map(async (tab) => {
    const response = tab.waitForResponse((res) => res.request().method() === 'POST');
    await tab.getByRole('button', { name: 'Save v2.2' }).click();
    // Enhanced actions carry the redirect status in JSON so fetch does not follow it.
    const result = await response;
    if (result.ok()) {
      const redirect = await result.json();
      expect(redirect.type).toBe('redirect');
      return redirect.status as number;
    }
    return result.status();
  }));
  expect([...statuses].sort()).toEqual([303, 409]);
  const winner = statuses.indexOf(303);
  const loser = 1 - winner;
  await expect(pages[winner].getByText(attempts[winner], { exact: true })).toBeVisible();
  await expect(pages[loser].getByText(/A newer version was saved before yours/)).toBeVisible();
  await expect(pages[loser].getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue(attempts[loser]);
  await expect(pages[loser].getByRole('button', { name: 'Save v2.3' })).toBeVisible();
  await pages[winner].reload();
  await expect(pages[winner].getByRole('navigation', { name: 'Recipe versions' }).getByRole('link')).toHaveCount(5);
});

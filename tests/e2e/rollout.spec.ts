import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { test } from './fixture.ts';

test('shares the kit shell, keyboard navigation, theme and recovery across routes', async ({ page, colorScheme, browserName }) => {
  // Safari uses Option+Tab to include links and buttons with its default system settings.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const shell = page.locator('.sn-system');
  const original = colorScheme === 'dark' ? 'rgb(21, 28, 33)' : 'rgb(238, 244, 244)';
  const switched = colorScheme === 'dark' ? 'rgb(238, 244, 244)' : 'rgb(21, 28, 33)';
  await expect(shell).toHaveCSS('background-color', original);
  await expect(page.getByRole('banner')).toHaveClass(/\bsn-tray\b/);
  const skip = page.getByRole('link', { name: 'Skip to content' });
  const brand = page.getByRole('link', { name: 'Mise recipe box' });
  await expect(brand).toHaveText('Mise');
  await expect(page).toHaveTitle('Recipe box · Mise');
  const theme = page.getByRole('button', { name: 'Dark mode', exact: true });
  await page.keyboard.press(tab);
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.goto('/?keyboard=1');
  await page.keyboard.press(tab);
  await expect(skip).toBeFocused();
  await page.keyboard.press(tab);
  await expect(brand).toBeFocused();
  await page.keyboard.press(tab);
  await expect(theme).toBeFocused();
  await page.keyboard.press('Space');
  await expect(shell).toHaveCSS('background-color', switched);
  await page.getByRole('contentinfo').getByRole('link', { name: 'UI kit' }).click();
  await expect(page).toHaveURL('/ui-kit');
  await expect(shell).toHaveCSS('background-color', switched);
  await page.getByRole('contentinfo').getByRole('link', { name: 'Recipe box' }).click();
  await expect(page).toHaveURL('/');
  await expect(shell).toHaveCSS('background-color', switched);
  expect((await page.goto('/recipes/missing'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'A missing page' })).toBeVisible();
  await expect(page.locator('.sn-feedback--error')).toContainText('That recipe is not in this notebook.');
  await expect(shell).toHaveCSS('background-color', switched);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
  await page.getByRole('link', { name: 'Back to the recipe box' }).click();
  await expect(page).toHaveURL('/');
});

test('keeps long recipe values and shared controls usable at narrow widths', async ({ page, hasTouch, browserName }) => {
  if (hasTouch) await page.setViewportSize({ width: 320, height: 720 });
  const width = page.viewportSize()!.width;
  async function expectNoOverflow() {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  const title = `Supper ${'LongTitle'.repeat(9)}`;
  const unit = 'LongUnit'.repeat(4);
  const name = 'LongIngredient'.repeat(8);
  const step = `Roast gently.\n${'SeasonToTaste'.repeat(25)}`;
  await page.goto('/recipes/new');
  await page.getByLabel(/Recipe title/).fill(title);
  await page.getByLabel(/Base servings/).fill('1');
  await page.getByRole('button', { name: 'Add component' }).click();
  await page.getByLabel('Component 1 name').fill('Sauce');
  const component = page.getByRole('region', { name: 'Component 1' });
  await component.getByRole('textbox', { name: 'Amount 1', exact: true }).fill('1000000');
  await component.getByRole('textbox', { name: 'Unit 1', exact: true }).fill(unit);
  await component.getByRole('textbox', { name: 'Ingredient 1', exact: true }).fill(name);
  await component.getByRole('textbox', { name: 'Step 1', exact: true }).fill(step);
  await page.getByLabel(/Results/).fill('Taste before serving.\n' + 'CheckSeasoning'.repeat(25));
  const nestedLabel = component.getByRole('textbox', { name: 'Ingredient 1', exact: true });
  await nestedLabel.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  const remove = component.getByRole('button', { name: 'Remove ingredient 1' });
  await expect(remove).toBeFocused();
  await expect(remove).toHaveCSS('outline-style', 'solid');
  await expect(remove).toHaveCSS('outline-width', '3px');
  const bounds = await remove.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  await expectNoOverflow();
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await page.getByRole('textbox', { name: 'Servings to cook' }).fill('1000');
  const row = page.locator('.sn-ingredient-list .sn-ingredient');
  await expect(row).toHaveText(`1000000000 ${unit} ${name}`);
  await expect(page.locator('.sn-method p')).toHaveText(step);
  expect(await page.locator('.sn-method p').evaluate((paragraph) => paragraph.scrollWidth)).toBeLessThanOrEqual(
    await page.locator('.sn-method p').evaluate((paragraph) => paragraph.clientWidth)
  );
  await expectNoOverflow();
  await page.getByRole('link', { name: 'History', exact: true }).press('Enter');
  const history = page.getByRole('region', { name: 'Version history' });
  await expect(history).toBeFocused();
  await expect(history.locator('[aria-current="page"]')).toHaveCount(1);
  await page.getByRole('link', { name: 'Recipe box', exact: true }).click();
  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await expectNoOverflow();
});

import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator } from '@playwright/test';
import { kitTest, test } from './fixture.ts';

kitTest('shows the kit with no MongoDB, navigates sections, and persists the app theme', async ({ page, hasTouch, colorScheme }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  const result = await page.goto('/ui-kit');
  expect(result?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'Kitchen workbench' })).toBeVisible();
  if (!hasTouch) await page.getByRole('link', { name: 'Supper Notes recipe box' }).hover();

  const theme = page.getByRole('button', { name: 'Dark mode', exact: true });
  const frame = page.locator('.sn-system');
  const dark = colorScheme === 'dark';
  const lightPage = 'rgb(238, 244, 244)';
  const darkPage = 'rgb(21, 28, 33)';
  const original = dark ? darkPage : lightPage;
  const switched = dark ? lightPage : darkPage;
  await expect(frame).toHaveCSS('background-color', original);
  await expect(theme).toHaveAttribute('aria-pressed', String(dark));
  await theme.click();
  await expect(frame).toHaveCSS('background-color', switched);
  await page.reload();
  await expect(theme).toHaveAttribute('aria-pressed', String(!dark));
  await expect(frame).toHaveCSS('background-color', switched);
  await theme.click();
  await expect(frame).toHaveCSS('background-color', original);

  const nav = page.getByRole('navigation', { name: 'UI kit sections' });
  for (const section of ['Foundations', 'Actions', 'Fields', 'Surfaces', 'Recipe']) {
    await nav.getByRole('link', { name: section, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${section.toLowerCase()}$`));
    await expect(page.locator(`#${section.toLowerCase()}`)).toBeInViewport();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => document.documentElement.clientWidth));
  expect(requests.filter((path) => path === '/' || path.endsWith('/__data.json') || path.startsWith('/recipes'))).toEqual([]);

  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }))).toEqual([]);
  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

kitTest('shows contrasting citrus keyboard outlines on the header and tasting panel', async ({ page }) => {
  await page.goto('/ui-kit');
  const header = page.getByRole('banner');
  const brand = header.getByRole('link', { name: 'Supper Notes recipe box' });
  const theme = header.getByRole('button', { name: 'Dark mode', exact: true });
  const panel = page.locator('.tasting-pane');
  const rating = panel.getByRole('group', { name: 'Tasting score' });
  const citrus = await header.locator('.site-mark').evaluate((mark) => getComputedStyle(mark).backgroundColor);

  function luminance(rgb: string) {
    const channels = rgb.match(/\d+/g)?.slice(0, 3).map((value) => {
      const srgb = Number(value) / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
    if (channels?.length !== 3) throw new Error(`Expected an RGB color, got ${rgb}`);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  async function expectCitrusOutline(target: Locator, surface: Locator, name: string) {
    await expect(target).toHaveCSS('outline-style', 'solid');
    await expect(target).toHaveCSS('outline-width', '3px');
    const outline = await target.evaluate((el) => getComputedStyle(el).outlineColor);
    const background = await surface.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect.soft(outline, `${name} outline color`).toBe(citrus);
    const [low, high] = [luminance(outline), luminance(background)].sort((a, b) => a - b);
    expect.soft((high + 0.05) / (low + 0.05), `${name} outline contrast`).toBeGreaterThanOrEqual(3);
  }

  await page.keyboard.press('Tab');
  await brand.focus();
  await expect(brand).toBeFocused();
  await expectCitrusOutline(brand, header, 'Brand');
  await theme.focus();
  await expect(theme).toBeFocused();
  await expectCitrusOutline(theme, header, 'Theme switch');

  await rating.getByRole('radio', { name: '4.5 stars', exact: true }).focus();
  await page.keyboard.press('ArrowLeft');
  const focusedScore = rating.getByRole('radio', { name: '4 stars', exact: true });
  await expect(focusedScore).toBeFocused();
  await expectCitrusOutline(focusedScore.locator('+ label'), panel, 'Rating');
});

kitTest('scales ingredient amounts to the serving bounds, rates in halves, and resets on reload', async ({ page, hasTouch }) => {
  const activate = (locator: Locator) => hasTouch ? locator.tap() : locator.click();
  await page.goto('/ui-kit');
  const decrease = page.getByRole('button', { name: 'Decrease servings' });
  const increase = page.getByRole('button', { name: 'Increase servings' });
  const servings = page.getByRole('status', { name: 'Servings', exact: true });
  const ingredients = page.getByRole('list', { name: 'Ingredients' });
  const potatoes = ingredients.getByRole('listitem').filter({ hasText: 'Baby potatoes' });
  await expect(potatoes).toHaveText('600 g Baby potatoes');
  await activate(decrease);
  await expect(potatoes).toHaveText('450 g Baby potatoes');
  await expect(ingredients.getByRole('listitem').filter({ hasText: 'Lemon zest' })).toHaveText('3/4 tsp Lemon zest');
  await activate(decrease);
  await expect(decrease).toBeDisabled();
  await expect(servings).toHaveText('2');
  for (let i = 0; i < 6; i++) await activate(increase);
  await expect(increase).toBeDisabled();
  await expect(servings).toHaveText('8');
  await expect(potatoes).toHaveText('1200 g Baby potatoes');

  const rating = page.getByRole('group', { name: 'Tasting score' });
  const half = rating.getByRole('radio', { name: '3.5 stars', exact: true });
  if (hasTouch) {
    await rating.locator('label').filter({ hasText: /^3\.5 stars$/ }).tap();
  } else {
    await rating.getByRole('radio', { name: '4.5 stars', exact: true }).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(half).toBeFocused();
    await expect(half.locator('+ label')).toHaveCSS('outline-style', 'solid');
  }
  await expect(half).toBeChecked();
  await expect(page.getByLabel('Current tasting score')).toHaveText('3.5 / 5');
  const version = page.locator('.sn-badge--version');
  await expect(version).toBeVisible();
  await expect(version).toHaveText(/v1\.2.*Recipe version 1\.2/);

  const typedGroup = page.getByRole('group', { name: 'Sample servings' });
  const typed = typedGroup.getByRole('textbox');
  await typed.fill('10001');
  await expect(typed).toHaveValue('10001');
  await expect(typed).toHaveAccessibleDescription('Enter a whole number from 1 to 1000. Using 4 servings.');
  await activate(typedGroup.getByRole('button', { name: 'Increase sample servings' }));
  await expect(typed).toHaveValue('5');
  const editableScore = page.getByRole('group', { name: 'Sample rating' });
  await activate(editableScore.getByRole('button', { name: 'Clear rating' }));
  await expect(editableScore.getByText('Not rated')).toBeVisible();
  await expect(page.getByRole('img', { name: '4.5 out of 5 stars' })).toBeVisible();
  await page.reload();
  await expect(potatoes).toHaveText('600 g Baby potatoes');
  await expect(page.getByLabel('Current tasting score')).toHaveText('4.5 / 5');
});

kitTest('uses native form controls, explains invalid input, and guards a busy action', async ({ page, hasTouch, browserName }) => {
  const activate = (locator: Locator) => hasTouch ? locator.tap() : locator.click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ui-kit');
  const fields = page.getByRole('region', { name: 'Fields & choices' });
  const course = fields.getByRole('combobox', { name: 'Course' });
  await activate(course);
  if (!hasTouch && browserName === 'chromium') {
    await expect(page.locator('select:open')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.locator('select:open')).toHaveCount(0);
    await expect(course).toHaveValue('Side dish');
    await course.focus();
    await page.keyboard.press('m'); // native type-ahead while the picker is closed
  } else {
    // OS-rendered picker options are outside the browser automation surface.
    await fields.getByRole('heading', { name: 'Fields & choices' }).click();
    await expect(course).toHaveValue('Side dish');
    await course.selectOption({ label: 'Main course' });
  }
  await expect(fields.getByText('Selected: Main course')).toBeVisible();
  const option = fields.getByRole('radio', { name: 'Air fryer' });
  await activate(option);
  await expect(option).toBeChecked();
  const skins = fields.getByRole('checkbox', { name: 'Leave skins on' });
  await activate(skins);
  await expect(skins).not.toBeChecked();
  await expect(fields.getByRole('textbox', { name: 'Recipe version' })).toBeDisabled();
  const notes = fields.getByRole('textbox', { name: 'Cook’s notes' });
  await notes.fill('Add extra dill.');
  await expect(notes).toHaveValue('Add extra dill.');

  const title = fields.getByRole('textbox', { name: 'Recipe title (required)' });
  const check = fields.getByRole('button', { name: 'Check title' });
  await activate(check);
  await expect(title).toBeFocused();
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await expect(title).toHaveAccessibleDescription('Enter a title before continuing.');
  await title.fill('Sheet-pan carrots');
  await expect(title).not.toHaveAttribute('aria-invalid');
  await activate(check);
  await expect(fields.getByRole('status')).toHaveText('“Sheet-pan carrots” is ready to use.');

  const actions = page.getByRole('region', { name: 'Actions' });
  await expect(actions.getByRole('button', { name: 'Publish recipe' })).toBeDisabled();
  await activate(actions.getByRole('button', { name: 'Save sample' }));
  const saving = actions.getByRole('button', { name: 'Saving sample…' });
  await expect(saving).toBeDisabled();
  await expect(saving).toHaveAttribute('aria-busy', 'true');
  expect(await saving.evaluate((button) => {
    (button as HTMLButtonElement).click();
    return getComputedStyle(button, '::before').animationName;
  })).toBe('none');
  await expect(actions.getByRole('status')).toHaveText('Sample saved 1 time in this demo.');
  await activate(actions.getByRole('button', { name: 'Clear saves' }));
  await expect(actions.getByRole('status')).toHaveText('Sample saves cleared.');
  await activate(actions.getByRole('button', { name: 'Add a sample serving' }));
  await expect(actions.getByRole('status')).toHaveText('Recipe scaled to 5 servings.');
  await activate(actions.getByRole('button', { name: 'Reset recipe' }));
  await expect(page.getByRole('status', { name: 'Servings', exact: true })).toHaveText('4');
});

test('discovers the UI kit from the recipe box footer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'UI kit' }).click();
  await expect(page).toHaveURL(/\/ui-kit$/);
  await expect(page.getByRole('heading', { name: 'Lemon & dill potatoes' })).toBeVisible();
});

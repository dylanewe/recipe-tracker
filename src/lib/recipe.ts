export type IngredientDraft = { amount: string; unit: string; name: string };
export type Step = { text: string };
export type GroupDraft = { ingredients: IngredientDraft[]; steps: Step[] };
export type ComponentDraft = GroupDraft & { name: string };
export type RecipeDraft = GroupDraft & {
  title: string;
  description: string;
  servings: string;
  rating: string;
  results: string;
  components: ComponentDraft[];
};
export type Ingredient = IngredientDraft & { quantity: number | null };
type Group = { ingredients: Ingredient[]; steps: Step[] };
export type Recipe = Group & {
  title: string;
  description: string;
  servings: number;
  rating: number;
  results: string;
  components: (Group & { name: string })[];
};
export type Version = { label: string; savedAt: string };
export type Snapshot = Version & { recipe: Recipe };
export type Increment = 'minor' | 'major';
export type Issues = Record<string, string>;

export const limits = {
  title: 100, description: 600, results: 1600, component: 80, components: 8,
  amount: 24, unit: 32, name: 120, steps: 20, step: 500, ingredients: 30, servings: 1000
};

export const emptyIngredient = (): IngredientDraft => ({ amount: '', unit: '', name: '' });
export const emptyStep = (): Step => ({ text: '' });
export const emptyGroup = (): GroupDraft => ({ ingredients: [emptyIngredient()], steps: [emptyStep()] });
export const emptyDraft = (): RecipeDraft => ({
  title: '', description: '', servings: '4', rating: '0', results: '', ...emptyGroup(), components: []
});

export function toDraft(recipe: Recipe): RecipeDraft {
  function group({ ingredients, steps }: Group): GroupDraft {
    return {
      ingredients: ingredients.map(({ amount, unit, name }) => ({ amount, unit, name })),
      steps: steps.map(({ text }) => ({ text }))
    };
  }
  return {
    title: recipe.title, description: recipe.description, servings: String(recipe.servings),
    rating: String(recipe.rating), results: recipe.results, ...group(recipe),
    components: recipe.components.map((part) => ({ name: part.name, ...group(part) }))
  };
}

const vulgar: Record<string, string> = {
  '¼': '1/4', '½': '1/2', '¾': '3/4', '⅐': '1/7', '⅑': '1/9', '⅒': '1/10',
  '⅓': '1/3', '⅔': '2/3', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5',
  '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8'
};

/** Parse a measured amount, or return null for text that is not a positive amount. */
export function parseAmount(value: string): number | null {
  const normalized = value.replace(/[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/gu, (char) => ` ${vulgar[char]}`)
    .replace(/⁄/gu, '/').trim();
  let amount: number;
  if (/^(?:\d+(?:\.\d+)?|\.\d+)$/u.test(normalized)) {
    amount = Number(normalized);
  } else {
    const fraction = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/u.exec(normalized);
    if (!fraction) return null;
    const [, whole, top, bottom] = fraction;
    if (Number(bottom) === 0 || (whole !== undefined && Number(top) >= Number(bottom))) return null;
    amount = Number(whole ?? 0) + Number(top) / Number(bottom);
  }
  return Number.isFinite(amount) && amount > 0 && amount <= 1_000_000 ? amount : null;
}

export function parseServings(value: string): number | null {
  const n = Number(value);
  return /^\d+$/u.test(value.trim()) && Number.isInteger(n) && n >= 1 && n <= limits.servings ? n : null;
}

const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 6, useGrouping: false });
const tinyDecimal = new Intl.NumberFormat('en', { maximumSignificantDigits: 6, useGrouping: false });
export function formatAmount(quantity: number): string {
  const whole = Math.floor(quantity);
  const remainder = quantity - whole;
  if (remainder === 0) return String(whole);
  for (let denominator = 2; denominator <= 64; denominator++) {
    const numerator = Math.round(remainder * denominator);
    if (numerator > 0 && numerator < denominator && Math.abs(remainder - numerator / denominator) < 1e-10) {
      return `${whole ? `${whole} ` : ''}${numerator}/${denominator}`;
    }
  }
  return (quantity < 0.000001 ? tinyDecimal : decimal).format(quantity);
}

export function scaledAmount(ingredient: Ingredient, base: number, servings: number): string {
  if (ingredient.quantity === null || servings === base) return ingredient.amount;
  return formatAmount(ingredient.quantity * servings / base);
}

export function nextVersion(latest: string, increment: Increment): string {
  const [major, minor] = latest.split('.').map(Number);
  return increment === 'major' ? `${major + 1}.0` : `${major}.${minor + 1}`;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

// The wire shape is checked separately so invalid field values can be returned intact.
export function readDraft(raw: FormDataEntryValue | null): RecipeDraft | null {
  if (typeof raw !== 'string' || raw.length > 400_000) return null;
  let malformed = false;
  function text(value: unknown): string {
    if (typeof value === 'string') return value;
    malformed = true;
    return '';
  }
  function list<T>(value: unknown, max: number, convert: (value: unknown) => T): T[] {
    // Soft wire limits allow validation to report modest overflows without dropping rows.
    if (!Array.isArray(value) || value.length > max * 2) {
      malformed = true;
      return [];
    }
    return value.map(convert);
  }
  function group(value: unknown): GroupDraft {
    const item = record(value);
    return {
      ingredients: list(item.ingredients, limits.ingredients, (entry) => {
        const { amount, unit, name } = record(entry);
        return { amount: text(amount), unit: text(unit), name: text(name) };
      }),
      steps: list(item.steps, limits.steps, (entry) => ({ text: text(record(entry).text) }))
    };
  }
  try {
    const data = record(JSON.parse(raw));
    const draft: RecipeDraft = {
      title: text(data.title), description: text(data.description), servings: text(data.servings),
      rating: text(data.rating), results: text(data.results), ...group(data),
      components: list(data.components, limits.components, (entry) => ({ name: text(record(entry).name), ...group(entry) }))
    };
    return malformed ? null : draft;
  } catch {
    return null;
  }
}

export function validateDraft(draft: RecipeDraft): { recipe: Recipe; issues?: never } | { recipe?: never; issues: Issues } {
  const issues: Issues = {};
  function text(raw: string, key: string, max: number, field: string, required?: string): string {
    const value = raw.trim();
    if (!value && required) issues[key] = required;
    else if (value.length > max) issues[key] = `${field} must be ${max} characters or fewer.`;
    return value;
  }
  function group(value: GroupDraft, prefix: string): Group {
    if (value.ingredients.length > limits.ingredients) issues[`${prefix}-ingredients`] = `Use at most ${limits.ingredients} ingredients per group.`;
    if (value.steps.length > limits.steps) issues[`${prefix}-steps`] = `Use at most ${limits.steps} steps per group.`;
    const ingredients = value.ingredients.flatMap((row, i) => {
      if (![row.amount, row.unit, row.name].some((field) => field.trim())) return [];
      const path = `${prefix}-ingredient-${i}`;
      const name = text(row.name, `${path}-name`, limits.name, 'Ingredient name', 'Enter an ingredient name, or clear this row.');
      const amount = text(row.amount, `${path}-amount`, limits.amount, 'Amount');
      const unit = text(row.unit, `${path}-unit`, limits.unit, 'Unit');
      const quantity = amount ? parseAmount(amount) : null;
      if (amount && quantity === null && !issues[`${path}-amount`]) {
        issues[`${path}-amount`] = 'Use a positive amount like 2, 0.5, 1/2 or 1 1/2. Leave it blank if unmeasured.';
      }
      return [{ name, amount, unit, quantity }];
    });
    const steps = value.steps.flatMap((row, i) => {
      const instruction = text(row.text, `${prefix}-step-${i}`, limits.step, 'Step');
      return instruction ? [{ text: instruction }] : [];
    });
    return { ingredients, steps };
  }
  const title = text(draft.title, 'title', limits.title, 'Title', 'Give your recipe a title.');
  const description = text(draft.description, 'description', limits.description, 'Description');
  const results = text(draft.results, 'results', limits.results, 'Results');
  const servings = parseServings(draft.servings);
  if (servings === null) issues.servings = `Enter a whole number from 1 to ${limits.servings}.`;
  const rating = Number(draft.rating);
  if (!/^(?:[0-4](?:\.5)?|5)$/u.test(draft.rating)) issues.rating = 'Choose a rating from 0 to 5 in half-star increments.';
  if (draft.components.length > limits.components) issues.components = `Use at most ${limits.components} components.`;
  const root = group(draft, 'main');
  const components = draft.components.map((part, i) => {
    const key = `part-${i}`;
    const name = text(part.name, `${key}-name`, limits.component, 'Component name', 'Name this component, or remove it.');
    const content = group(part, key);
    if (!content.ingredients.length && !content.steps.length) issues[key] = 'Add an ingredient or step to this component, or remove it.';
    return { name, ...content };
  });
  if (!root.ingredients.length && !root.steps.length && !components.length) issues.main = 'Add at least one ingredient, step or component.';
  if (Object.keys(issues).length || servings === null) return { issues };
  return { recipe: { title, description, servings, rating, results, ...root, components } };
}

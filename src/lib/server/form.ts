import { readDraft, validateDraft } from '#lib/recipe.ts';
import { MongoNetworkError, MongoServerSelectionError } from 'mongodb';

export function parseRecipeForm(data: FormData) {
  const draft = readDraft(data.get('draft'));
  if (!draft) return { issue: 'This form could not be read. If the problem persists, reload the editor and try again.' } as const;
  return { draft, ...validateDraft(draft) };
}

export function saveRetryMessage(cause: unknown): string {
  if (!(cause instanceof MongoServerSelectionError || cause instanceof MongoNetworkError)) throw cause;
  return 'Your draft is still here. Check that MongoDB is running, then try again. If the connection dropped mid-save, check the recipe box in another tab first.';
}

export function isVersion(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d{0,7}\.(?:0|[1-9]\d{0,7})$/u.test(value);
}

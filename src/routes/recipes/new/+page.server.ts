import { fail, redirect } from '@sveltejs/kit';
import { recipes } from '#lib/server/db.ts';
import { parseRecipeForm, saveRetryMessage } from '#lib/server/form.ts';
import type { Actions } from './$types';

export const actions: Actions = {
  default: async ({ request }) => {
    const parsed = parseRecipeForm(await request.formData());
    if ('issue' in parsed) return fail(400, { message: parsed.issue });
    if (!parsed.recipe) return fail(422, { draft: parsed.draft, issues: parsed.issues });
    let id: string;
    try {
      id = await (await recipes()).create(parsed.recipe);
    } catch (cause) {
      return fail(503, { draft: parsed.draft, message: saveRetryMessage(cause) });
    }
    redirect(303, `/recipes/${id}`);
  }
};

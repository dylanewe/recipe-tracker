import { error, fail, redirect } from '@sveltejs/kit';
import { recipes } from '#lib/server/db.ts';
import { isVersion, parseRecipeForm, saveRetryMessage } from '#lib/server/form.ts';
import { toDraft } from '#lib/recipe.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
  const entry = await (await recipes()).get(params.id);
  if (!entry) error(404, 'That recipe is not in this notebook.');
  const source = url.searchParams.get('version');
  if (source === null) redirect(303, `/recipes/${params.id}/edit?version=${entry.latest}`);
  const snapshot = entry.versions.find(({ label }) => label === source);
  if (!snapshot) error(404, 'That version is not in this recipe.');
  return { id: params.id, source, latest: entry.latest, draft: toDraft(snapshot.recipe) };
};

export const actions: Actions = {
  default: async ({ params, url, request }) => {
    const data = await request.formData();
    const parsed = parseRecipeForm(data);
    if ('issue' in parsed) return fail(400, { message: parsed.issue });
    const latest = data.get('latest');
    const source = data.get('source');
    const increment = data.get('increment');
    if (!isVersion(latest) || !isVersion(source) || url.searchParams.get('version') !== source
      || (increment !== 'minor' && increment !== 'major')) {
      return fail(400, { draft: parsed.draft, message: 'Choose a minor or major version and review the source before saving.' });
    }
    const draftState = { draft: parsed.draft, increment, source, latest };
    if (!parsed.recipe) return fail(422, { ...draftState, issues: parsed.issues });
    let label: string;
    try {
      const store = await recipes();
      const result = await store.append(params.id, latest, source, increment, parsed.recipe);
      if (result.status === 'conflict') {
        const current = await store.get(params.id);
        return fail(409, {
          ...draftState, latest: current?.latest ?? latest,
          message: 'A newer version was saved before yours. Your changes are still here. Review the latest version and new version number before saving again.'
        });
      }
      if (result.status === 'full') {
        return fail(422, { ...draftState, message: 'This recipe has reached its storage limit. Copy your changes into a new recipe to keep its history intact.' });
      }
      label = result.label;
    } catch (cause) {
      return fail(503, { ...draftState, message: saveRetryMessage(cause) });
    }
    redirect(303, `/recipes/${params.id}?version=${label}`);
  }
};

import { error, fail, redirect } from '@sveltejs/kit';
import { recipes } from '#lib/server/db.ts';
import { isVersion } from '#lib/server/form.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
  const entry = await (await recipes()).get(params.id);
  if (!entry) error(404, 'That recipe is not in this notebook.');
  const label = url.searchParams.get('version') ?? entry.pinned ?? entry.latest;
  const snapshot = entry.versions.find((version) => version.label === label);
  if (!snapshot) error(404, 'That version is not in this recipe.');
  return {
    id: params.id, snapshot, latest: entry.latest, pinned: entry.pinned,
    history: entry.versions.map(({ label, savedAt }) => ({ label, savedAt })).reverse()
  };
};

export const actions: Actions = {
  pin: async ({ params, request }) => {
    const label = (await request.formData()).get('version');
    if (!isVersion(label)) return fail(400, { pinError: 'Choose a version from this recipe to pin.' });
    if (!await (await recipes()).pin(params.id, label)) return fail(404, { pinError: 'That version is not in this recipe.' });
    redirect(303, `/recipes/${params.id}`);
  },
  unpin: async ({ params }) => {
    if (!await (await recipes()).pin(params.id, null)) return fail(404, { pinError: 'That recipe is not in this notebook.' });
    redirect(303, `/recipes/${params.id}`);
  }
};

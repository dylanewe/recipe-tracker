import { recipes } from '#lib/server/db.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ entries: await (await recipes()).list() });

import { MongoServerError, ObjectId, type Db } from 'mongodb';
import { nextVersion } from '../recipe.ts';
import type { Increment, Recipe, Snapshot } from '../recipe.ts';

type Entry = { latest: string; pinned: string | null; updatedAt: string; versions: Snapshot[] };
export type RecipeCard = { id: string; version: string; pinned: boolean; recipe: Pick<Recipe, 'title' | 'description' | 'servings' | 'rating'>; components: number };

function objectId(id: string): ObjectId | null {
  return /^[a-f\d]{24}$/iu.test(id) ? new ObjectId(id) : null;
}

export function recipeStore(db: Db) {
  const collection = db.collection<Entry>('recipes');
  return {
    async list(): Promise<RecipeCard[]> {
      return collection.aggregate<RecipeCard>([
        { $sort: { updatedAt: -1, _id: -1 } },
        { $project: {
          pinned: { $ne: ['$pinned', null] },
          visible: { $arrayElemAt: [{ $filter: { input: '$versions', as: 'snap', cond: { $eq: ['$$snap.label', { $ifNull: ['$pinned', '$latest'] }] } } }, 0] }
        } },
        { $project: {
          _id: 0, id: { $toString: '$_id' }, pinned: 1, version: '$visible.label',
          recipe: {
            title: '$visible.recipe.title', description: '$visible.recipe.description',
            servings: '$visible.recipe.servings', rating: '$visible.recipe.rating'
          }, components: { $size: '$visible.recipe.components' }
        } }
      ]).toArray();
    },
    async get(id: string) {
      const _id = objectId(id);
      return _id ? collection.findOne({ _id }) : null;
    },
    async create(recipe: Recipe): Promise<string> {
      const savedAt = new Date().toISOString();
      const result = await collection.insertOne({
        latest: '1.0', pinned: null, updatedAt: savedAt, versions: [{ label: '1.0', savedAt, recipe }]
      });
      return result.insertedId.toHexString();
    },
    async append(id: string, expectedLatest: string, source: string, increment: Increment, recipe: Recipe) {
      const _id = objectId(id);
      if (!_id) return { status: 'conflict' } as const;
      const label = nextVersion(expectedLatest, increment);
      const savedAt = new Date().toISOString();
      try {
        // Compare and append in a single document write. A pin does not participate in the CAS.
        const result = await collection.updateOne({ _id, latest: expectedLatest, 'versions.label': source }, {
          $push: { versions: { label, savedAt, recipe } },
          $set: { latest: label, updatedAt: savedAt }
        });
        return result.matchedCount ? { status: 'saved', label } as const : { status: 'conflict' } as const;
      } catch (error) {
        if (error instanceof MongoServerError && [10334, 17419, 13548].includes(error.code as number)) {
          return { status: 'full' } as const;
        }
        throw error;
      }
    },
    async pin(id: string, label: string | null): Promise<boolean> {
      const _id = objectId(id);
      if (!_id) return false;
      const result = await collection.updateOne(
        label === null ? { _id } : { _id, 'versions.label': label },
        { $set: { pinned: label } }
      );
      return result.matchedCount === 1;
    }
  };
}

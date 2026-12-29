import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MongoClient } from 'mongodb';
import { emptyDraft, validateDraft } from '#lib/recipe.ts';
import { recipeStore } from '#lib/server/store.ts';
import { startMongo } from './mongo.ts';

function recipe(title: string) {
  const result = validateDraft({ ...emptyDraft(), title, steps: [{ text: 'Cook.' }] });
  assert.ok(result.recipe);
  return result.recipe;
}

test('immutable history, compare-and-append races and a replaceable pin persist in MongoDB', async (t) => {
  const server = await startMongo();
  const client = new MongoClient(server.getUri());
  t.after(async () => {
    try { await client.close(); } finally { await server.stop(); }
  });
  const db = (await client.connect()).db('recipe_store_test');
  const store = recipeStore(db);
  assert.deepEqual(await store.list(), []);
  const id = await store.create(recipe('First'));
  const other = await store.create(recipe('Other'));
  assert.deepEqual(await store.append(id, '1.0', '1.0', 'minor', recipe('Second')), { status: 'saved', label: '1.1' });
  assert.equal(await store.pin(id, '1.0'), true);
  const race = await Promise.all([
    store.append(id, '1.1', '1.0', 'major', recipe('Third from original')),
    store.append(id, '1.1', '1.1', 'major', recipe('Third from latest'))
  ]);
  assert.equal(race.filter((result) => result.status === 'saved' && result.label === '2.0').length, 1);
  assert.equal(race.filter((result) => result.status === 'conflict').length, 1);
  const entry = await store.get(id);
  assert.ok(entry);
  assert.deepEqual(entry.versions.map(({ label }) => label), ['1.0', '1.1', '2.0']);
  assert.deepEqual(entry.versions.slice(0, 2).map(({ recipe }) => recipe.title), ['First', 'Second']);
  assert.equal(entry.latest, '2.0');
  assert.equal(entry.pinned, '1.0');
  assert.equal((await store.list()).find((row) => row.id === id)?.recipe.title, 'First');
  assert.equal(await store.pin(other, '2.0'), false);
  assert.equal(await store.pin(id, '1.1'), true);
  assert.equal((await store.get(id))?.pinned, '1.1');
  assert.equal(await store.pin(id, null), true);
  assert.deepEqual((await store.get(id))?.versions, entry.versions);
  assert.equal((await store.list()).find((row) => row.id === id)?.version, '2.0');
});

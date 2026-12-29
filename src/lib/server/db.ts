import { dev } from '$app/env';
import { MONGODB_DATABASE, MONGODB_URI } from '$app/env/private';
import { MongoClient } from 'mongodb';
import { recipeStore } from './store';

let connection: Promise<MongoClient> | undefined;

if (!dev) {
  process.once('sveltekit:shutdown', () => {
    void connection?.then((client) => client.close()).catch(() => undefined);
  });
}

export async function recipes() {
  if (!MONGODB_URI || !MONGODB_DATABASE) {
    throw new Error('Set MONGODB_URI and MONGODB_DATABASE before using the recipe tracker.');
  }
  connection ??= new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).connect().catch((error) => {
    connection = undefined;
    throw error;
  });
  return recipeStore((await connection).db(MONGODB_DATABASE));
}

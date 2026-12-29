import { MongoMemoryServer } from 'mongodb-memory-server-core';

/** Uses a real mongod with a fresh temporary dbpath and loopback port, never the user's database. */
export function startMongo() {
  return MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION ?? '8.0.12' } });
}

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { test as base } from '@playwright/test';
import { startMongo } from '../mongo.ts';

async function freePort() {
  const listener = createServer().listen({ port: 0, host: '127.0.0.1' });
  await once(listener, 'listening');
  const address = listener.address();
  await new Promise<void>((resolve, reject) => listener.close((err) => err ? reject(err) : resolve()));
  if (address === null || typeof address === 'string') throw new Error('No HTTP port found');
  return address.port;
}

async function withNodeApp(readinessPath: string, use: (url: string) => Promise<void>, mongoUri?: string) {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const env: NodeJS.ProcessEnv = { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: url, SHUTDOWN_TIMEOUT: '2' };
  if (mongoUri) {
    env.MONGODB_URI = mongoUri;
    env.MONGODB_DATABASE = 'browser_test';
  } else {
    delete env.MONGODB_URI;
    delete env.MONGODB_DATABASE;
  }
  const server = spawn(process.execPath, ['build/index.js'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  const closed = once(server, 'close');
  let output = '';
  server.stdout.on('data', (chunk) => { output += chunk; });
  server.stderr.on('data', (chunk) => { output += chunk; });
  try {
    for (let i = 0; i < 70; i++) {
      const response = await fetch(`${url}${readinessPath}`, { signal: AbortSignal.timeout(1000) }).catch(() => null);
      if (response?.ok) {
        await response.text();
        await use(url);
        return;
      }
      if (server.exitCode !== null || response?.status === 500) break;
      await delay(100);
    }
    throw new Error(`The local recipe app failed to start:\n${output}`);
  } finally {
    server.kill('SIGTERM');
    const force = setTimeout(() => server.kill('SIGKILL'), 3000);
    try { await closed; } finally { clearTimeout(force); }
  }
}

export const test = base.extend<{ mongo: Awaited<ReturnType<typeof startMongo>> }>({
  mongo: async ({}, use) => {
    const mongo = await startMongo();
    try {
      await use(mongo);
    } finally {
      await mongo.stop();
    }
  },
  baseURL: async ({ mongo }, use) => withNodeApp('/', use, mongo.getUri())
});

export const kitTest = base.extend({
  baseURL: async ({}, use) => withNodeApp('/ui-kit', use)
});

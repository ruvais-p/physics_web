import { execFileSync, spawn } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const generated = 'node_modules/.prisma/client';

// Windows locks the engine DLL while Next.js is using it. Only reuse a
// generated client if both the installed versions and schema still match.
function currentWindowsClient() {
  if (process.platform !== 'win32') return false;
  const files = ['index.js', 'index.d.ts', 'schema.prisma', 'package.json', 'query_engine-windows.dll.node'];
  if (!files.every(file => existsSync(`${generated}/${file}`))) return false;
  const version = JSON.parse(readFileSync(`${generated}/package.json`, 'utf8')).version;
  const schema = file => readFileSync(file, 'utf8').trim()
    .replace(/"(?:[^"\\]|\\.)*"|\s+/g, token => token.startsWith('"') ? token : ' ');
  return version === require('@prisma/client/package.json').version
    && version === require('prisma/package.json').version
    && schema('prisma/schema.prisma') === schema(`${generated}/schema.prisma`);
}

if (!currentWindowsClient()) {
  const cli = join(dirname(require.resolve('prisma/package.json')), require('prisma/package.json').bin.prisma);
  execFileSync(process.execPath, [cli, 'generate'], { stdio: 'inherit' });
}

// Optional local Windows instance. Never start a server for an external DB.
const data = '.local-postgres/data';
if (process.platform === 'win32' && existsSync(`${data}/PG_VERSION`)) {
  const { loadEnvConfig } = require('@next/env');
  loadEnvConfig(process.cwd(), process.env.npm_lifecycle_event === 'predev');
  const url = process.env.DATABASE_URL;
  if (url && new URL(url).host === '127.0.0.1:55432') {
    const { PrismaClient } = require('@prisma/client');
    const db = new PrismaClient({ datasourceUrl: url });
    try {
      await db.$connect();
    } catch (error) {
      if (error.errorCode !== 'P1001') throw error;
      const log = openSync('.local-postgres/postgres.log', 'a');
      const server = spawn('.local-postgres/node_modules/@embedded-postgres/windows-x64/native/bin/postgres.exe',
        ['-D', data, '-h', '127.0.0.1', '-p', '55432'],
        { detached: true, windowsHide: true, stdio: ['ignore', log, log] });
      closeSync(log);
      server.unref();
      for (let attempt = 0; ; attempt++) {
        await delay(250);
        try {
          await db.$connect();
          break;
        } catch (retryError) {
          if (attempt >= 39 || server.exitCode !== null) throw retryError;
        }
      }
    } finally {
      await db.$disconnect();
    }
  }
}

// FR-01–FR-33, NFR-01 | AT-01–AT-50 | UML: isolated account/catalog/order stores for browser tests.
const { execFileSync, spawn } = require('node:child_process');
const { mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');

const backend = resolve(__dirname, '../../backend');
const directory = resolve(__dirname, '../.runtime');
if (!process.env.TEST_ADMIN_PASSWORD || process.env.TEST_ADMIN_PASSWORD === '<set-in-environment>') throw new Error('Set TEST_ADMIN_PASSWORD in the environment.');
rmSync(directory, { force: true, recursive: true });
mkdirSync(directory, { recursive: true });
writeFileSync(resolve(directory, 'clock.txt'), String(Date.parse('2030-01-01T04:00:00Z')));
process.env.DATABASE_URL = `file:${resolve(directory, 'acceptance.db')}`;
const schemaPath = resolve(directory, 'schema.prisma');
writeFileSync(schemaPath, readFileSync(resolve(backend, 'prisma/schema.prisma'), 'utf8').replace(/url\s*=\s*"file:[^"]+"/, 'url = env("DATABASE_URL")'));
execFileSync(process.execPath, [resolve(backend, 'node_modules/prisma/build/index.js'), 'db', 'push', '--schema', schemaPath, '--skip-generate'], { env: process.env, stdio: 'inherit' });
execFileSync(process.execPath, [resolve(backend, 'prisma/seed.js')], { env: { ...process.env, SEED_ADMIN_ACCOUNT: 'acceptance-admin', SEED_ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD }, stdio: 'inherit' });
const server = spawn(process.execPath, ['--require', resolve(__dirname, 'server-clock.cjs'), resolve(backend, 'dist/main.js')], { env: process.env, stdio: 'inherit' });
const stop = () => { server.kill('SIGTERM'); };
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
server.on('exit', code => { rmSync(directory, { recursive: true, force: true }); process.exit(code ?? 0); });

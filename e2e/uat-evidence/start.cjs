// S10 isolated runtime. No existing database is opened.
const { spawn, execFileSync } = require('node:child_process');
const { mkdtempSync, writeFileSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const root = resolve(__dirname, '../..');
const directory = mkdtempSync('/tmp/campus-s10-');
writeFileSync(`${directory}/acceptance.db`, '', { flag: 'wx' });
process.env.UAT_TEMP = directory;
process.env.DATABASE_URL = `file:${directory}/acceptance.db`;
process.env.NODE_PATH = resolve(root, 'backend/node_modules');
require('node:module').Module._initPaths();
writeFileSync(resolve(__dirname, 'runtime-path.txt'), directory);
writeFileSync(`${directory}/clock.txt`, String(Date.parse('2030-01-01T04:00:00Z')));
writeFileSync(`${directory}/schema.prisma`, readFileSync(`${root}/backend/prisma/schema.prisma`, 'utf8').replace(/url\s*=\s*"file:[^"]+"/, 'url = env("DATABASE_URL")'));
execFileSync(process.execPath, [`${root}/backend/node_modules/typescript/bin/tsc`, '-p', `${root}/backend/tsconfig.json`, '--outDir', `${directory}/dist`], { stdio: 'inherit' });
execFileSync(process.execPath, [`${root}/backend/node_modules/prisma/build/index.js`, 'db', 'push', '--schema', `${directory}/schema.prisma`, '--skip-generate'], { stdio: 'inherit' });
execFileSync(process.execPath, [`${root}/backend/prisma/seed.js`], { env: { ...process.env, SEED_ADMIN_ACCOUNT: 'acceptance-admin', SEED_ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD }, stdio: 'inherit' });
const backend = spawn(process.execPath, ['--require', `${__dirname}/runtime.cjs`, `${directory}/dist/main.js`], { stdio: 'inherit' });
const frontend = spawn(process.execPath, [`${__dirname}/vite.mjs`], { stdio: 'inherit' });
let runner;
const stop = () => { runner?.kill('SIGTERM'); backend.kill('SIGTERM'); frontend.kill('SIGTERM'); };
process.on('SIGTERM', stop);
backend.on('exit', () => { frontend.kill('SIGTERM'); runner?.kill('SIGTERM'); });
process.on('SIGINT', stop);
(async () => {
    let ready = false;
    for (let i = 0; i < 100; i += 1) {
        try {
            const a = await fetch('http://127.0.0.1:3100/api/catalog/merchants');
            const b = await fetch('http://127.0.0.1:5174');
            if (a.ok && b.ok) { ready = true; break; }
        } catch {}
        await new Promise(resolve => setTimeout(resolve, 200));
    }
    if (!ready) { stop(); throw new Error('S10 server startup failed'); }
    if (process.argv.includes('--serve')) { console.log('S10 servers ready'); return; }
    runner = spawn(process.execPath, [`${root}/e2e/node_modules/@playwright/test/cli.js`, 'test', '--config', `${__dirname}/playwright.config.ts`, ...process.argv.slice(2)], { stdio: 'inherit', env: process.env });
    runner.on('exit', code => { stop(); process.exitCode = code; });
})();

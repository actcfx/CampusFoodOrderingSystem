// S10 computer use. Start with the three TEST_*_PASSWORD variables in the invoking shell.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { request } = require('playwright');
const { createInterface } = require('node:readline');
const backend = path.resolve(__dirname, '../../backend');
const frontend = path.resolve(__dirname, '../../frontend');
const temp = fs.mkdtempSync('/tmp/campus-stories-');
const env = process.env;
const web = 'http://127.0.0.1:5174';
const api = 'http://127.0.0.1:3100/api';
let app, vite;
async function close() {
    await vite?.close();
    await app?.close();
    process.exit();
}
async function post(context, endpoint, data) {
    const response = await context.post(api + endpoint, { data });
    if (!response.ok()) throw new Error(endpoint);
    return response.json();
}
async function start() {
    if (![env.TEST_STUDENT_PASSWORD, env.TEST_ADMIN_PASSWORD, env.TEST_MERCHANT_PASSWORD].every(Boolean)) throw Error('Missing test environment');
    env.DATABASE_URL = 'file:' + temp + '/stories.db';
    fs.writeFileSync(temp + "/stories.db", "", { flag: "wx" });
    const schema = fs.readFileSync(backend + '/prisma/schema.prisma', 'utf8').replace(/url\s*=\s*"file:[^"]+"/, 'url = env("DATABASE_URL")');
    if (!schema.includes('env("DATABASE_URL")')) throw Error('Database override required');
    fs.writeFileSync(temp + '/schema.prisma', schema);
    function run(file, args, extra = {}) {
        execFileSync(process.execPath, [backend + file, ...args], { cwd: backend, env: { ...env, ...extra }, stdio: 'inherit' });
    }
    run('/node_modules/prisma/build/index.js', ['db', 'push', '--schema', temp + '/schema.prisma', '--skip-generate']);
    run('/prisma/seed.js', [], { SEED_ADMIN_PASSWORD: env.TEST_ADMIN_PASSWORD });
    run('/node_modules/typescript/bin/tsc', ['--outDir', temp + '/dist']);
    fs.symlinkSync(backend + '/node_modules', temp + '/node_modules');
    const { NestFactory } = require(backend + '/node_modules/@nestjs/core');
    const { AppModule } = require(temp + '/dist/app.module.js');
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    app.useBodyParser('json', { limit: '8mb' });
    app.setGlobalPrefix('api');
    await app.listen(3100, '127.0.0.1');
    const { createServer } = await import(frontend + '/node_modules/vite/dist/node/index.js');
    vite = await createServer({
        plugins: [{
            name: 'isolated-story-sessions',
            configureServer(server) {
                const roles = {
                    student: ['students', 'STU001', env.TEST_STUDENT_PASSWORD, '/'],
                    other: ['students', 'STU002', env.TEST_STUDENT_PASSWORD, '/'],
                    A: ['merchants', 'shop-A', env.TEST_MERCHANT_PASSWORD, '/merchant'],
                    B: ['merchants', 'shop-B', env.TEST_MERCHANT_PASSWORD, '/merchant'],
                    admin: ['administrators', 'fictional-admin', env.TEST_ADMIN_PASSWORD, '/administration']
                };
                server.middlewares.use('/uat', async (req, res) => {
                    if (req.headers.host !== '127.0.0.1:5174') return res.writeHead(403).end();
                    res.setHeader('Cache-Control', 'no-store');
                    const key = req.url.slice(1);
                    if (!key) {
                        res.setHeader('Content-Type', 'text/html');
                        return res.end(['guest', ...Object.keys(roles)].map(role =>
                            '<form method="post" action="/uat/' + role + '"><button>' + role + '</button></form>'
                        ).join(''));
                    }
                    if (req.method !== 'POST' || req.headers.origin !== web) return res.writeHead(403).end();
                    if (key === 'guest') {
                        return res.writeHead(303, { Location: '/', 'Set-Cookie': 'campus_session=; Path=/; Max-Age=0' }).end();
                    }
                    if (!Object.hasOwn(roles, key)) return res.writeHead(404).end();
                    const [endpoint, account, password, location] = roles[key];
                    const login = await fetch(api + '/accounts/' + endpoint + '/sign-in', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ [endpoint === 'students' ? 'studentNumber' : 'account']: account, password })
                    });
                    if (!login.ok) return res.writeHead(502).end();
                    res.writeHead(303, { Location: location, 'Set-Cookie': login.headers.get('set-cookie') }).end();
                });
            }
        }],
        root: frontend, cacheDir: temp + '/vite', configFile: false, envFile: false,
        server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3100' } }
    });
    await vite.listen();
    const admin = await request.newContext();
    await post(admin, '/accounts/administrators/sign-in', { account: 'fictional-admin', password: env.TEST_ADMIN_PASSWORD });
    for (const key of ['A', 'B']) {
        const account = 'shop-' + key;
        await post(admin, '/administration/merchants', { name: key + ' 測試店', account, description: '', initialPassword: env.TEST_MERCHANT_PASSWORD });
        const shop = await request.newContext();
        await post(shop, '/accounts/merchants/sign-in', { account, password: env.TEST_MERCHANT_PASSWORD });
        await post(shop, '/merchant/catalog/items', {
            name: key === 'A' ? '紅茶' : '飯糰', basePrice: 50, inventoryMode: 'QUANTITY', stockQuantity: 20,
            optionGroups: key === 'A' ? [{ minimumSelections: 1, maximumSelections: 1, options: [{ name: '少冰', surcharge: 0 }, { name: '加珍珠', surcharge: 5 }] }] : []
        });
    }
    for (const key of ['1', '2']) {
        await post(await request.newContext(), '/accounts/students', { studentNumber: 'STU00' + key, nickname: key === '1' ? '測試學生甲' : '測試學生乙', password: env.TEST_STUDENT_PASSWORD });
    }
    console.log('ready', web + '/uat');
    for await (const line of createInterface({ input: process.stdin })) {
        if (line.trim() === 'quit') break;
    }
    await close();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
start().catch(error => {
    console.error(error.name, error.message.split('\n')[0].slice(0, 100));
    return close();
});

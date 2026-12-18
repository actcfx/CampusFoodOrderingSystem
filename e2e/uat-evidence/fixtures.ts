// FR-01–FR-33 | AT-01–AT-50 | UML: browser/account/store preconditions, isolated per acceptance case.
import { test as base, expect, request, type APIRequestContext, type Page } from '@playwright/test';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import type { PrismaClient as Prisma } from '../../backend/node_modules/@prisma/client';

const requireBackend = createRequire(resolve(__dirname, '../../backend/package.json'));
const { PrismaClient } = requireBackend('@prisma/client') as { PrismaClient: typeof Prisma };
export const apiUrl = 'http://127.0.0.1:3100/api';
export const webUrl = 'http://127.0.0.1:5174';

export function password(name: string): string {
    const value = process.env[name];
    if (!value || value === '<set-in-environment>') throw new Error(`Set ${name} in the environment.`);
    return value;
}

export class BrowserData {
    admin!: APIRequestContext;
    db = new PrismaClient({ datasources: { db: { url: `file:${resolve(__dirname, `${process.env.UAT_TEMP}/acceptance.db`)}` } } });
    private contexts: APIRequestContext[] = [];

    async start() {
    password('TEST_STUDENT_PASSWORD'); password('TEST_MERCHANT_PASSWORD'); password('TEST_ADMIN_PASSWORD');
    this.setTime('2030-01-01T04:00:00Z');
    await this.db.selectedOption.deleteMany(); await this.db.orderLine.deleteMany(); await this.db.suborder.deleteMany(); await this.db.order.deleteMany();
    await this.db.customOption.deleteMany(); await this.db.optionGroup.deleteMany(); await this.db.item.deleteMany(); await this.db.category.deleteMany();
    await this.db.merchantAccount.deleteMany(); await this.db.merchant.deleteMany(); await this.db.studentAccount.deleteMany();
    await this.db.administratorAccount.deleteMany({ where: { account: { not: 'acceptance-admin' } } });
    this.admin = await this.context();
    expect((await this.admin.post(`${apiUrl}/accounts/administrators/sign-in`, { data: { account: 'acceptance-admin', password: password('TEST_ADMIN_PASSWORD') } })).ok()).toBe(true);
    }

    setTime(instant: string) {
    writeFileSync(resolve(__dirname, `${process.env.UAT_TEMP}/clock.txt`), String(Date.parse(instant)));
    }

    async context() {
    const context = await request.newContext(); this.contexts.push(context); return context;
    }

    async merchant(name = 'A 測試店', account = 'merchant-a') {
    const response = await this.admin.post(`${apiUrl}/administration/merchants`, { data: { name, account, initialPassword: password('TEST_MERCHANT_PASSWORD'), description: '' } });
    expect(response.ok()).toBe(true);
    const id = (await response.json()).merchantId as string;
    const api = await this.context();
    expect((await api.post(`${apiUrl}/accounts/merchants/sign-in`, { data: { account, password: password('TEST_MERCHANT_PASSWORD') } })).ok()).toBe(true);
    return { id, name, account, api };
    }

    async student(studentNumber = 'STU001') {
    const api = await this.context();
    expect((await api.post(`${apiUrl}/accounts/students`, { data: { studentNumber, nickname: '測試學生', password: password('TEST_STUDENT_PASSWORD') } })).ok()).toBe(true);
    return { studentNumber, api };
    }

    async item(merchant: { api: APIRequestContext }, overrides: Record<string, unknown> = {}) {
    const details = { name: '測試餐', basePrice: 50, inventoryMode: 'QUANTITY', stockQuantity: 20, optionGroups: [], ...overrides };
    const response = await merchant.api.post(`${apiUrl}/merchant/catalog/items`, { data: details });
    expect(response.ok()).toBe(true);
    return { id: (await response.json()).itemId as string, details };
    }

    async stop() { for (const context of this.contexts) await context.dispose(); await this.db.$disconnect(); }
}

export const test = base.extend<{ data: BrowserData }>({
    data: async ({ page }, use, info) => {
    const data = new BrowserData();
    await data.start();
    try { await use(data); }
    finally {
        const ids = info.title.match(/AT-\d+/g) || ['unknown'];
        const suffix = info.title.replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 145);
        if (page.url() !== 'about:blank') {
            for (const id of ids) await page.screenshot({ path: resolve(__dirname, `${id}-${suffix}.png`), fullPage: true, timeout: 5000, mask: [page.locator('input[type="password"]'), page.getByRole('status').filter({ hasText: '初始密碼' })] }).catch(() => {});
        }
        await data.stop();
    }
    },
});
export { expect };

export async function signIn(page: Page, role: 'student' | 'merchant' | 'administrator', account: string) {
    const route = role === 'administrator' ? 'administration' : role;
    await page.goto(`${webUrl}/${route}/sign-in`);
    await page.getByLabel(role === 'student' ? '學號' : '帳號', { exact: true }).fill(account);
    await page.getByLabel('密碼', { exact: true }).fill(password(role === 'student' ? 'TEST_STUDENT_PASSWORD' : role === 'merchant' ? 'TEST_MERCHANT_PASSWORD' : 'TEST_ADMIN_PASSWORD'));
    await page.getByRole('button', { name: '登入', exact: true }).click();
    await expect(page).toHaveURL(role === 'student' ? `${webUrl}/` : `${webUrl}/${route}`);
}

export function cart(page: Page) { return page.locator('section').filter({ has: page.getByRole('heading', { name: '購物車', exact: true }) }); }
export function cartLines(page: Page) { return cart(page).locator('article'); }

export async function openMenu(page: Page, name = 'A 測試店') {
    await page.getByRole('button', { name, exact: true }).click();
}

export async function addItem(page: Page, name = '測試餐', quantity = 1, note = '', options: string[] = []) {
    const item = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) }).filter({ has: page.getByRole('button', { name: '加入購物車', exact: true }) });
    // Quantity and note fields belong to the item selection flow described in AT-17–AT-19.
    await item.getByRole('button', { name: '加入購物車', exact: true }).click();
    const selection = page.locator('section').filter({ has: page.getByRole('heading', { name: new RegExp(`${name}.*(選項|選購|加入)`) }) });
    if (options.length > 0) for (const option of options) await selection.getByLabel(new RegExp(option)).check();
    await selection.getByLabel('數量', { exact: true }).fill(String(quantity));
    await selection.getByLabel('備註', { exact: true }).fill(note);
    await selection.getByRole('button', { name: /保存選擇|確認加入|加入購物車/ }).click();
}

export async function pickup(page: Page, merchant: string, time: string) {
    await cart(page).getByLabel(new RegExp(`${merchant}.*取餐時間|取餐時間.*${merchant}`)).fill(time);
}

export async function submit(page: Page) {
    await page.getByRole('button', { name: /確認送單|送出訂單/ }).click();
}

export function taipeiTime(minutes = 30, now = new Date('2030-01-01T04:00:00Z')): string {
    const date = new Date(now.getTime() + minutes * 60000 + 8 * 3600000);
    return date.toISOString().slice(0, 16);
}


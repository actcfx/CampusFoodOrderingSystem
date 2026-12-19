// FR-11–FR-15, FR-18, FR-19 | AT-16–AT-20, AT-40, AT-41, AT-43, AT-49.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: Cart, CartLine and browser session storage.
import { test, expect, addItem, cart, cartLines, openMenu, signIn, webUrl, type BrowserData } from './fixtures';
import type { Locator, Page } from '@playwright/test';

async function prepare(data: BrowserData, page: Page, signedIn = false, overrides: Record<string, unknown> = {}) {
    const merchant = await data.merchant();
    const item = await data.item(merchant, overrides);
    if (signedIn) { await data.student(); await signIn(page, 'student', 'STU001'); }
    else await page.goto('/');
    await openMenu(page);
    return { merchant, item };
}

async function editLine(page: Page, index: number, quantity: number, note: string, options: string[] = []) {
    await cartLines(page).nth(index).getByRole('button', { name: /修改明細|編輯明細|修改選項/ }).click();
    const editor = page.locator('section').filter({ has: page.getByRole('heading', { name: /測試餐.*(選項|修改|編輯)/ }) });
    await editor.getByLabel('數量', { exact: true }).fill(String(quantity));
    await editor.getByLabel('備註', { exact: true }).fill(note);
    for (const label of options) await editor.getByLabel(new RegExp(label)).check();
    await editor.getByRole('button', { name: /保存|確認/ }).click();
}

for (const signedIn of [false, true]) {
    const role = signedIn ? 'student' : 'guest';
    test(`AT-17 FR-12 ${role} enforces quantity bounds, sold-out state and unchanged stock`, async ({ page, data }) => {
    const { merchant, item } = await prepare(data, page, signedIn, { stockQuantity: 5 });
    const manual = await data.item(merchant, { name: '手動可售餐', inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false });
    await data.item(merchant, { name: '手動售完餐', inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: true });
    await data.item(merchant, { name: '零庫存餐', stockQuantity: 0 });
    await openMenu(page);
    for (const quantity of [0, 100, 1.5, 6]) {
        await addItem(page, '測試餐', quantity);
        await expect(page.getByRole('alert')).toBeVisible();
        await expect(page.getByLabel('數量', { exact: true })).toHaveValue(String(quantity));
        await expect(cartLines(page)).toHaveCount(0);
        await page.getByRole('button', { name: '取消', exact: true }).click();
    }
    await addItem(page, '測試餐', 5); await expect(cartLines(page)).toHaveCount(1);
    await addItem(page, '手動可售餐', 99); await expect(cartLines(page)).toHaveCount(2);
    for (const name of ['手動售完餐', '零庫存餐']) {
        const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
        await expect(card.getByRole('button', { name: '加入購物車', exact: true })).toBeDisabled();
    }
    expect((await data.db.item.findUniqueOrThrow({ where: { id: item.id } })).stockQuantity).toBe(5);
    expect((await data.db.item.findUniqueOrThrow({ where: { id: manual.id } })).stockQuantity).toBeNull();
    });

    test(`AT-19 FR-12 FR-14 ${role} merges only identical additions and keeps equal edited lines separate`, async ({ page, data }) => {
    await prepare(data, page, signedIn, { inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false,
        optionGroups: [{ minimumSelections: 1, maximumSelections: 1, options: [{ name: '選項甲', surcharge: 0 }, { name: '選項乙', surcharge: 5 }] }],
    });
    await addItem(page, '測試餐', 1, '甲備註', ['選項甲']);
    await addItem(page, '測試餐', 2, '甲備註', ['選項甲']);
    await expect(cartLines(page)).toHaveCount(1); await expect(cartLines(page).first()).toContainText(/3/);
    await addItem(page, '測試餐', 1, '甲備註', ['選項乙']);
    await addItem(page, '測試餐', 1, '乙備註', ['選項甲']);
    await expect(cartLines(page)).toHaveCount(3);
    await editLine(page, 2, 2, '甲備註', ['選項甲']);
    await expect(cartLines(page)).toHaveCount(3);
    await cartLines(page).nth(1).getByRole('button', { name: /移除|刪除/ }).click();
    await expect(cartLines(page)).toHaveCount(2);
    });
}

test('AT-18 FR-13 accepts empty/200-character notes and rejects 201 characters as plain text', async ({ page, data }) => {
    await prepare(data, page, true);
    await addItem(page, '測試餐', 1, '');
    await addItem(page, '測試餐', 1, '註'.repeat(200));
    await expect(cartLines(page)).toHaveCount(2);
    await addItem(page, '測試餐', 1, '註'.repeat(201));
    await expect(cartLines(page)).toHaveCount(2);
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await addItem(page, '測試餐', 1, '<b>純文字</b>');
    await expect(cart(page).getByText('<b>純文字</b>', { exact: true })).toBeVisible();
    await expect(cart(page).locator('b')).toHaveCount(0);
});

test('AT-20 FR-15 preserves only the same tab cart across refresh/login and keeps other tabs separate', async ({ browser, page, data }) => {
    const { merchant } = await prepare(data, page, false, { name: '甲餐', optionGroups: [{ minimumSelections: 1, maximumSelections: 1, options: [{ name: '甲選項', surcharge: 0 }] }] });
    await data.item(merchant, { name: '乙餐' }); await data.student();
    await page.clock.install({ time: new Date('2030-01-01T03:59:59Z') }); await page.clock.pauseAt(new Date('2030-01-01T04:00:00Z'));
    await addItem(page, '甲餐', 2, '甲備註', ['甲選項']);
    const second = await browser.newContext(); const secondPage = await second.newPage();
    try {
    await signIn(secondPage, 'student', 'STU001'); await openMenu(secondPage); await addItem(secondPage, '乙餐', 1, '乙備註');
    await page.reload(); await expect(cart(page)).toContainText('甲備註');
    const storage = await page.evaluate(() => ({ session: Object.values(sessionStorage), local: Object.values(localStorage) }));
    expect(storage.session.some(value => value.includes('甲備註'))).toBe(true);
    expect(storage.local.some(value => value.includes('甲備註'))).toBe(false);
    // Database cart persistence is checked against every application table, not just a selected model.
    const tables = await data.db.$queryRawUnsafe<{ name: string }[]>("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'");
    for (const table of tables) {
        const rows = await data.db.$queryRawUnsafe(`SELECT * FROM "${table.name.replaceAll('"', '""')}"`);
        expect(JSON.stringify(rows, (_key, value) => typeof value === 'bigint' ? value.toString() : value).includes('甲備註')).toBe(false);
    }
    await signIn(page, 'student', 'STU001'); await page.reload(); await page.clock.fastForward(11 * 60000);
    await page.reload(); await expect(cart(page)).toContainText('甲餐'); await expect(cart(page)).toContainText('甲選項'); await expect(cart(page)).toContainText('甲備註');
    await expect(cart(page)).not.toContainText('乙餐'); await expect(cart(page)).not.toContainText('乙備註');
    const independent = await browser.newContext(); const fresh = await independent.newPage();
    try { await fresh.goto(`${webUrl}/`); await expect(cartLines(fresh)).toHaveCount(0); } finally { await independent.close(); }
    } finally { await second.close(); }
});

test('AT-40 FR-12 FR-14 rejects merge/edit limits without changing valid lines or reducing the input', async ({ page, data }) => {
    const { merchant } = await prepare(data, page, false, { stockQuantity: 5 });
    await data.item(merchant, { name: '手動餐', inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false });
    const stockLine = cartLines(page).filter({ has: page.getByRole('heading', { name: '測試餐', exact: true }) });
    const manualLine = cartLines(page).filter({ has: page.getByRole('heading', { name: '手動餐', exact: true }) });
    async function editItem(line: Locator, name: string, quantity: number) {
    await line.getByRole('button', { name: /修改明細|編輯明細|修改選項/ }).click();
    const editor = page.locator('section').filter({ has: page.getByRole('heading', { name: new RegExp(`${name}.*(選項|修改|編輯)`) }) });
    await editor.getByLabel('數量', { exact: true }).fill(String(quantity));
    await editor.getByLabel('備註', { exact: true }).fill('');
    await editor.getByRole('button', { name: /保存|確認/ }).click();
    }
    await openMenu(page); await addItem(page, '測試餐', 3); await addItem(page, '測試餐', 3);
    await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByLabel('數量', { exact: true })).toHaveValue('3');
    await expect(stockLine).toContainText(/3/); await page.getByRole('button', { name: '取消', exact: true }).click();
    await editItem(stockLine, '測試餐', 6); await expect(page.getByRole('alert')).toBeVisible(); await expect(stockLine).toContainText(/3/);
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await addItem(page, '手動餐', 99); await addItem(page, '手動餐', 1); await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('button', { name: '取消', exact: true }).click();
    for (const quantity of [100, 0]) {
    await editItem(manualLine, '手動餐', quantity);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(manualLine).toContainText(/99/);
    await page.getByRole('button', { name: '取消', exact: true }).click();
    }
});

for (const elapsed of [600000, 600001]) {
    test(`AT-41 FR-15 guest cart at ${elapsed}ms uses the inclusive ten-minute boundary`, async ({ page, data }) => {
    await prepare(data, page); await page.clock.install({ time: new Date('2030-01-01T03:59:59Z') }); await page.clock.pauseAt(new Date('2030-01-01T04:00:00Z'));
    await addItem(page);
    if (elapsed === 600000) {
        await expect(cartLines(page)).toHaveCount(1);
        // Confirm the last modification is saved while the clock is still paused at t0.
        await page.reload();
        await expect(cartLines(page)).toHaveCount(1);
    }
    await page.clock.fastForward(elapsed); await page.reload();
    await expect(cartLines(page)).toHaveCount(elapsed <= 600000 ? 1 : 0);
    });
}

test('AT-41 FR-15 restarts the guest expiry period at the last modification', async ({ page, data }) => {
    await prepare(data, page); await page.clock.install({ time: new Date('2030-01-01T03:59:59Z') }); await page.clock.pauseAt(new Date('2030-01-01T04:00:00Z'));
    await addItem(page); await page.clock.fastForward(9 * 60000); await editLine(page, 0, 2, '修改備註');
    const editedLine = cartLines(page).first();
    await expect(editedLine.getByText('數量 2', { exact: true })).toBeVisible();
    await expect(editedLine.getByText('修改備註', { exact: true })).toBeVisible();
    await page.clock.fastForward(2 * 60000); await page.reload(); await expect(cartLines(page)).toHaveCount(1);
    await expect(editedLine.getByText('數量 2', { exact: true })).toBeVisible();
    await expect(editedLine.getByText('修改備註', { exact: true })).toBeVisible();
    await page.clock.fastForward(8 * 60000 + 1); await page.reload(); await expect(cartLines(page)).toHaveCount(0);
});

test('AT-43 SC-01 FR-18 FR-19 counts the option amount once for P50 A10 q2', async ({ page, data }) => {
    await prepare(data, page, false, { basePrice: 50, optionGroups: [{ minimumSelections: 1, maximumSelections: 1, options: [{ name: '加料', surcharge: 10 }] }] });
    await addItem(page, '測試餐', 2, '', ['加料']);
    const line = cartLines(page).first();
    await expect(line).toContainText(/單價.*50/); await expect(line).toContainText(/加購.*20/); await expect(line).toContainText(/小計.*120/);
});

test('AT-49 SC-07 FR-12 FR-14 merges into the first equal line and never skips an over-limit first match', async ({ page, data }) => {
    await prepare(data, page, false, { inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false });
    await addItem(page, '測試餐', 98, '甲'); await addItem(page, '測試餐', 1, '乙');
    await editLine(page, 1, 1, '甲'); await expect(cartLines(page)).toHaveCount(2);
    await addItem(page, '測試餐', 1, '甲');
    await expect(cartLines(page).nth(0)).toContainText(/99/); await expect(cartLines(page).nth(1)).toContainText(/1/);
    await addItem(page, '測試餐', 1, '甲'); await expect(page.getByRole('alert')).toBeVisible();
    await expect(cartLines(page)).toHaveCount(2); await expect(cartLines(page).nth(0)).toContainText(/99/);
    await expect(page.getByLabel('數量', { exact: true })).toHaveValue('1');
});

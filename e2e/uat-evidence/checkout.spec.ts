// FR-01, FR-02, FR-06, FR-10–FR-13, FR-16–FR-25, FR-28, FR-31 | AT-18, AT-21–AT-29, AT-32, AT-37, AT-44, AT-45, AT-48.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: Student UI, Order Service and Inventory.
import { test, expect, apiUrl, webUrl, signIn, openMenu, addItem, cart, cartLines, pickup, submit, taipeiTime, type BrowserData } from './fixtures';
import type { Page } from '@playwright/test';

async function prepare(data: BrowserData, page: Page, options: { signedIn?: boolean; secondMerchant?: boolean; stock?: number; price?: number; surcharge?: number; discount?: number; secondDiscount?: number; manual?: boolean } = {}) {
    const a = await data.merchant();
    const details = { basePrice: options.price ?? 50, stockQuantity: options.stock ?? 20,
    ...(options.manual ? { inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false } : {}),
    optionGroups: options.surcharge === undefined ? [] : [{ minimumSelections: 1, maximumSelections: 1, options: [{ name: '加料', surcharge: options.surcharge }] }],
    };
    const itemA = await data.item(a, details);
    if (options.discount !== undefined) await data.db.merchant.update({ where: { id: a.id }, data: { fixedDiscount: options.discount } });
    const b = options.secondMerchant ? await data.merchant('B 測試店', 'merchant-b') : null;
    const itemB = b ? await data.item(b, { name: '乙餐', basePrice: 40 }) : null;
    if (b && options.secondDiscount !== undefined) await data.db.merchant.update({ where: { id: b.id }, data: { fixedDiscount: options.secondDiscount } });
    await data.student();
    if (options.signedIn === false) await page.goto('/'); else await signIn(page, 'student', 'STU001');
    await openMenu(page);
    return { a, b, itemA, itemB };
}

async function readyPickup(page: Page, secondMerchant = false) {
    await pickup(page, 'A 測試店', taipeiTime(30));
    if (secondMerchant) await pickup(page, 'B 測試店', taipeiTime(60));
}

async function savedOrder(data: BrowserData) {
    await expect.poll(() => data.db.order.count()).toBe(1);
    return data.db.order.findFirstOrThrow({ include: { suborders: { include: { lines: { include: { selectedOptions: true } } } } } });
}

test('AT-18 FR-13 saves literal line notes and makes them available to the owning merchant', async ({ page, data }) => {
    const fixture = await prepare(data, page);
    await addItem(page, '測試餐', 1, '<b>純文字</b>'); await readyPickup(page); await submit(page);
    const order = await savedOrder(data);
    const response = await fixture.a.api.get(`${apiUrl}/merchant/orders/${order.orderId}`);
    expect(response.ok()).toBe(true);
    expect((await response.json()).suborders[0].lines[0].note).toBe('<b>純文字</b>');
});

const invalidPickup = [
    { name: 'missing', value: '' }, { name: 'past', value: '2030-01-01T11:59' },
    { name: 'equal to submission', value: '2030-01-01T12:00' }, { name: 'next day', value: '2030-01-02T12:30' },
];
for (const scenario of invalidPickup) {
    test(`AT-21 FR-17 rejects a ${scenario.name} pickup time for either merchant atomically`, async ({ page, data }) => {
    await prepare(data, page, { secondMerchant: true });
    await addItem(page); await openMenu(page, 'B 測試店'); await addItem(page, '乙餐');
    await readyPickup(page, true); await pickup(page, 'B 測試店', scenario.value);
    await submit(page); await expect(page.getByRole('alert')).toBeVisible();
    expect(await data.db.order.count()).toBe(0); expect(await data.db.suborder.count()).toBe(0);
    await expect(cartLines(page)).toHaveCount(2);
    });
}

test('AT-21 FR-17 revalidates a formerly future time at submission', async ({ page, data }) => {
    await prepare(data, page); await addItem(page); await pickup(page, 'A 測試店', '2030-01-01T12:01');
    data.setTime('2030-01-01T04:02:00Z'); await submit(page);
    await expect(page.getByRole('alert')).toBeVisible(); expect(await data.db.order.count()).toBe(0); await expect(cartLines(page)).toHaveCount(1);
});

test('AT-21 FR-17 uses the Taipei date across midnight and accepts the same-day future', async ({ page, data }) => {
    await prepare(data, page); await addItem(page); data.setTime('2029-12-31T16:05:00Z');
    await pickup(page, 'A 測試店', '2029-12-31T23:59'); await submit(page);
    await expect(page.getByRole('alert')).toBeVisible(); expect(await data.db.order.count()).toBe(0);
    await pickup(page, 'A 測試店', '2030-01-01T00:30'); await submit(page);
    expect((await savedOrder(data)).suborders[0].pickupTime.toISOString()).toBe('2029-12-31T16:30:00.000Z');
});

test('AT-23 FR-16 FR-18 FR-19 FR-21 displays integer line, merchant and whole-order totals on cart/result/query', async ({ page, data }) => {
    const fixture = await prepare(data, page, { secondMerchant: true, surcharge: 10, discount: 10 });
    const secondA = await data.item(fixture.a, { name: '甲配餐', basePrice: 30 });
    await openMenu(page); await addItem(page, '測試餐', 2, '', ['加料']); await addItem(page, '甲配餐');
    await openMenu(page, 'B 測試店'); await addItem(page, '乙餐');
    const firstLine = cartLines(page).filter({ has: page.getByRole('heading', { name: '測試餐', exact: true }) });
    await expect(firstLine).toContainText(/單價.*50/); await expect(firstLine).toContainText(/加購.*20/); await expect(firstLine).toContainText(/小計.*120/);
    await expect(cart(page)).toContainText(/折扣.*10/); await expect(cart(page)).toContainText(/總額.*180/);
    await readyPickup(page, true); await submit(page); const order = await savedOrder(data);
    expect(order.total).toBe(180n);
    expect(order.suborders.find(suborder => suborder.merchantId === fixture.a.id)).toMatchObject({ discount: 10n, total: 140n });
    expect(order.suborders.find(suborder => suborder.merchantId === fixture.b!.id)).toMatchObject({ discount: 0n, total: 40n });
    await expect(page.getByText(new RegExp(order.orderId))).toBeVisible(); await expect(page.getByText(/整筆.*180/)).toBeVisible();
    for (const amount of [/單價[\s\S]*50/, /加購[\s\S]*20/, /小計[\s\S]*120/, /折扣[\s\S]*10/, /折扣[\s\S]*0/, /總額[\s\S]*140/, /總額[\s\S]*40/]) await expect(page.getByRole('main')).toContainText(amount);
    await page.getByRole('link', { name: /查看訂單|訂單明細|查詢訂單/ }).click();
    await expect(page.getByText(/整筆.*180/)).toBeVisible(); await expect(page.getByText(/加購.*20/)).toBeVisible();
    for (const amount of [/單價[\s\S]*50/, /小計[\s\S]*120/, /折扣[\s\S]*10/, /折扣[\s\S]*0/, /總額[\s\S]*140/, /總額[\s\S]*40/]) await expect(page.getByRole('main')).toContainText(amount);
    for (const [merchant, total] of [[fixture.a, '140'], [fixture.b!, '40']] as const) {
    const result = await merchant.api.get(`${apiUrl}/merchant/orders/${order.orderId}`);
    expect(result.ok()).toBe(true); const body = await result.json(); expect(body.suborders).toHaveLength(1); expect(body.suborders[0].total).toBe(total); expect(body.total).toBeUndefined();
    }
    expect((await data.db.item.findUniqueOrThrow({ where: { id: secondA.id } })).basePrice).toBe(30n);
});

for (const [discount, effective, total] of [[null, 0, 60], [0, 0, 60], [10, 10, 50], [60, 60, 0], [61, 0, 60]] as const) {
    test(`AT-24 FR-20 computes S60 with D${discount} as discount ${effective} and total ${total}`, async ({ page, data }) => {
    await prepare(data, page, { price: 50, surcharge: 10, ...(discount === null ? {} : { discount }) });
    await addItem(page, '測試餐', 1, '', ['加料']); await readyPickup(page); await submit(page);
    const order = await savedOrder(data); expect(order.total).toBe(BigInt(total)); expect(order.suborders[0].discount).toBe(BigInt(effective));
    await expect(page.getByText(new RegExp(`折扣.*${effective}`))).toBeVisible();
    });
}

test('AT-25 FR-01 FR-24 blocks guest checkout then submits the preserved cart using only the student identity', async ({ page, data }) => {
    await prepare(data, page, { signedIn: false }); await addItem(page); await readyPickup(page); await submit(page);
    expect(await data.db.order.count()).toBe(0); await expect(cartLines(page)).toHaveCount(1);
    await signIn(page, 'student', 'STU001'); await readyPickup(page);
    const submitted = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/api/student/orders'));
    await submit(page); const payload = (await submitted).postDataJSON();
    for (const field of ['phone', 'email', 'address', 'realName', 'cardNumber']) expect(payload).not.toHaveProperty(field);
    const order = await savedOrder(data); const student = await data.db.studentAccount.findUniqueOrThrow({ where: { studentNumber: 'STU001' } });
    expect(order.studentAccountId).toBe(student.id);
});

for (const change of ['disabled merchant', 'unlisted item', 'zero stock', 'manual sold out', 'deleted item', 'invalid option', 'insufficient stock', 'expired pickup'] as const) {
    test(`AT-26 FR-17 FR-22 FR-24 rejects the whole checkout for ${change} and preserves all stock and lines`, async ({ page, data }) => {
    const fixture = await prepare(data, page, { secondMerchant: true, surcharge: 10 });
    await addItem(page, '測試餐', 2, '', ['加料']); await openMenu(page, 'B 測試店'); await addItem(page, '乙餐'); await readyPickup(page, true);
    if (change === 'disabled merchant') await data.admin.patch(`${apiUrl}/administration/merchants/${fixture.a.id}/deactivate`);
    if (change === 'unlisted item') await fixture.a.api.patch(`${apiUrl}/merchant/catalog/items/${fixture.itemA.id}/listing`, { data: { listed: false } });
    if (change === 'zero stock') await data.db.item.update({ where: { id: fixture.itemA.id }, data: { stockQuantity: 0 } });
    if (change === 'manual sold out') await data.db.item.update({ where: { id: fixture.itemA.id }, data: { inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: null, manuallySoldOut: true } });
    if (change === 'deleted item') await fixture.a.api.delete(`${apiUrl}/merchant/catalog/items/${fixture.itemA.id}`);
    if (change === 'invalid option') await data.db.customOption.deleteMany({ where: { optionGroup: { itemId: fixture.itemA.id } } });
    if (change === 'insufficient stock') await data.db.item.update({ where: { id: fixture.itemA.id }, data: { stockQuantity: 1 } });
    if (change === 'expired pickup') data.setTime('2030-01-01T05:01:00Z');
    const before = await data.db.item.findMany({ select: { id: true, stockQuantity: true }, orderBy: { id: 'asc' } });
    await submit(page); await expect(page.getByRole('alert')).toBeVisible();
    expect(await data.db.order.count()).toBe(0); expect(await data.db.suborder.count()).toBe(0);
    expect(await data.db.item.findMany({ select: { id: true, stockQuantity: true }, orderBy: { id: 'asc' } })).toEqual(before);
    await expect(cartLines(page)).toHaveCount(2);
    });
}

test('AT-26 FR-22 permits a manually available item without quantity-mode stock', async ({ page, data }) => {
    await prepare(data, page, { manual: true }); await addItem(page, '測試餐', 2); await readyPickup(page); await submit(page);
    expect((await savedOrder(data)).suborders[0].lines[0].quantity).toBe(2);
});

for (const change of ['base price', 'selected surcharge', 'discount', 'overlarge discount still ineffective'] as const) {
    test(`AT-27 FR-20 FR-23 waits for a new confirmation after changing ${change}`, async ({ page, data, browser }) => {
    const ineffective = change === 'overlarge discount still ineffective';
    const fixture = await prepare(data, page, { price: ineffective ? 40 : 50, surcharge: ineffective ? undefined : 10, discount: ineffective ? 50 : 10 });
    await addItem(page, '測試餐', 1, '', ineffective ? [] : ['加料']); await readyPickup(page);
    const merchantPage = await browser.newPage();
    await signIn(merchantPage, 'merchant', fixture.a.account);
    if (change === 'base price' || change === 'selected surcharge') {
        await merchantPage.getByRole('button', { name: '編輯品項', exact: true }).click();
        await merchantPage.getByLabel(change === 'base price' ? '基礎單價' : '加價', { exact: true }).fill(change === 'base price' ? '70' : '20');
        await merchantPage.getByRole('button', { name: '保存品項', exact: true }).click();
        await expect(merchantPage.getByRole('button', { name: '保存品項', exact: true })).toHaveCount(0);
    } else {
        await merchantPage.getByLabel('固定減額', { exact: true }).fill(ineffective ? '60' : '15');
        await merchantPage.getByRole('button', { name: '保存固定減額', exact: true }).click();
        await expect(merchantPage.getByText('資料已保存', { exact: true })).toBeVisible();
    }
    await merchantPage.screenshot({ path: `${__dirname}/AT-27-merchant-${change.replaceAll(' ', '-')}.png`, fullPage: true });
    await merchantPage.close();
    const before = (await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity;
    await submit(page); await expect(page.getByText(/金額.*變|重新確認|再次確認|更新後/)).toBeVisible();
    expect(await data.db.order.count()).toBe(0); expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity).toBe(before);
    if (ineffective) await expect(cart(page)).toContainText(/總額.*40/);
    await page.getByRole('button', { name: /再次確認|確認新金額|確認更新|重新確認/ }).click();
    await savedOrder(data);
    });
}

test('AT-28 FR-24 concurrent students compete for exactly one final stock unit', async ({ browser, data }) => {
    const merchant = await data.merchant(); const item = await data.item(merchant, { stockQuantity: 1 });
    await data.student('STU001'); await data.student('STU002');
    const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
    const pages = await Promise.all(contexts.map(context => context.newPage()));
    try {
    for (let index = 0; index < pages.length; index += 1) { await signIn(pages[index], 'student', `STU00${index + 1}`); await openMenu(pages[index]); await addItem(pages[index]); await readyPickup(pages[index]); }
    await Promise.all(pages.map(submit));
    await expect.poll(() => data.db.order.count()).toBe(1); expect(await data.db.suborder.count()).toBe(1);
    expect((await data.db.item.findUniqueOrThrow({ where: { id: item.id } })).stockQuantity).toBe(0);
    await expect.poll(async () => Promise.all(pages.map(async page => cartLines(page).count()))).toEqual(expect.arrayContaining([0, 1]));
    const failedPage = (await cartLines(pages[0]).count()) === 1 ? pages[0] : pages[1]; await expect(failedPage.getByRole('alert')).toContainText(/庫存|不足|售完/);
    for (let index = 0; index < pages.length; index += 1) await pages[index].screenshot({ path: `${__dirname}/AT-28-student-${index + 1}.png`, fullPage: true });
    } finally { for (const context of contexts) await context.close(); }
});

test('AT-29 FR-25 parallel retries, response loss and changed-content reconfirmation preserve one result per confirmation', async ({ page, data }) => {
    const fixture = await prepare(data, page); await addItem(page); await readyPickup(page);
    const originalRequest = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/api/student/orders'));
    let dropped = false;
    await page.route('**/api/student/orders', async route => {
    if (route.request().method() !== 'POST' || dropped) { await route.continue(); return; }
    dropped = true; await route.fetch(); await route.abort('failed');
    });
    await submit(page); const payload = (await originalRequest).postDataJSON();
    const first = await savedOrder(data); const stock = (await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity;
    const results = await Promise.all([page.request.post(`${apiUrl}/student/orders`, { data: payload }), page.request.post(`${apiUrl}/student/orders`, { data: payload })]);
    for (const result of results) { expect(result.ok()).toBe(true); expect((await result.json()).orderId).toBe(first.orderId); }
    expect(await data.db.order.count()).toBe(1); expect(await data.db.suborder.count()).toBe(1); expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity).toBe(stock);
    await page.unroute('**/api/student/orders');
    await cartLines(page).first().getByRole('button', { name: /修改明細|編輯明細|修改選項/ }).click();
    await page.getByLabel('數量', { exact: true }).fill('2'); await page.getByRole('button', { name: /保存選擇|保存明細/ }).click();
    await readyPickup(page); await submit(page); await expect.poll(() => data.db.order.count()).toBe(2);
    expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity).toBe(stock! - 2);
});

test('AT-32 FR-02 FR-03 FR-04 FR-05 FR-22 hides disabled merchants and preserves an invalid cart', async ({ page, data }) => {
    const fixture = await prepare(data, page); await addItem(page); await readyPickup(page);
    await data.admin.patch(`${apiUrl}/administration/merchants/${fixture.a.id}/deactivate`);
    await page.reload(); await expect(page.getByRole('button', { name: 'A 測試店', exact: true })).toHaveCount(0);
    await expect(cartLines(page)).toHaveCount(1); await readyPickup(page); await submit(page);
    await expect(page.getByRole('alert')).toBeVisible(); expect(await data.db.order.count()).toBe(0); await expect(cartLines(page)).toHaveCount(1);
});

test('AT-37 FR-21 FR-31 completes checkout/query while requesting only displayed amounts', async ({ page, data }) => {
    await prepare(data, page); await addItem(page); await readyPickup(page);
    const paymentFields = page.getByLabel(/信用卡|卡號|付款方式|付款狀態|支付/);
    await expect(paymentFields).toHaveCount(0); await submit(page); const order = await savedOrder(data);
    await expect(page.getByText(new RegExp(order.orderId))).toBeVisible(); await expect(paymentFields).toHaveCount(0);
    await page.getByRole('link', { name: /查看訂單|訂單明細|查詢訂單/ }).click();
    await expect(page.getByText(/子訂單總額\s+NT\$50$/)).toBeVisible();
    await expect(page.getByText(/^整筆訂單總額\s+NT\$50$/)).toBeVisible();
    await expect(paymentFields).toHaveCount(0);
});

test('AT-44 SC-02 FR-16 FR-17 FR-20 FR-24 FR-26 creates one atomic two-merchant order', async ({ page, data }) => {
    const fixture = await prepare(data, page, { secondMerchant: true, discount: 10, secondDiscount: 5 });
    await addItem(page, '測試餐', 2); await openMenu(page, 'B 測試店'); await addItem(page, '乙餐'); await readyPickup(page, true); await submit(page);
    const order = await savedOrder(data); expect(order.suborders).toHaveLength(2); expect(await data.db.suborder.count()).toBe(2);
    expect(order.suborders.find(suborder => suborder.merchantId === fixture.a.id)).toMatchObject({ status: 'PENDING', discount: 10n, pickupTime: new Date('2030-01-01T04:30:00Z') });
    expect(order.suborders.find(suborder => suborder.merchantId === fixture.b!.id)).toMatchObject({ status: 'PENDING', discount: 5n, pickupTime: new Date('2030-01-01T05:00:00Z') });
    expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity).toBe(18);
    expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemB!.id } })).stockQuantity).toBe(19); await expect(cartLines(page)).toHaveCount(0);
});

test('AT-44 SC-02 FR-24 aggregates repeated-item quantities across different notes before any write', async ({ page, data }) => {
    const fixture = await prepare(data, page, { secondMerchant: true, stock: 5 });
    await addItem(page, '測試餐', 3, '甲'); await addItem(page, '測試餐', 3, '乙'); await openMenu(page, 'B 測試店'); await addItem(page, '乙餐'); await readyPickup(page, true); await submit(page);
    await expect(page.getByRole('alert')).toBeVisible(); expect(await data.db.order.count()).toBe(0); expect(await data.db.suborder.count()).toBe(0);
    expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity).toBe(5);
    expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemB!.id } })).stockQuantity).toBe(20); await expect(cartLines(page)).toHaveCount(3);
});

test('AT-45 SC-03 FR-25 returns the same saved order for a successful confirmation retry', async ({ page, data }) => {
    const fixture = await prepare(data, page); await addItem(page); await readyPickup(page);
    const sent = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/api/student/orders'));
    await submit(page); const payload = (await sent).postDataJSON(); const original = await savedOrder(data);
    const stock = (await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity;
    const result = await page.request.post(`${apiUrl}/student/orders`, { data: payload }); expect(result.ok()).toBe(true); expect((await result.json()).orderId).toBe(original.orderId);
    expect(await data.db.order.count()).toBe(1); expect(await data.db.suborder.count()).toBe(1); expect((await data.db.item.findUniqueOrThrow({ where: { id: fixture.itemA.id } })).stockQuantity).toBe(stock);
});

test('AT-48 SC-06 FR-20 FR-21 permits excessive discounts as zero with whole-order total90', async ({ page, data }) => {
    const fixture = await prepare(data, page, { secondMerchant: true, price: 50, surcharge: 10, discount: 10, secondDiscount: 50 });
    await addItem(page, '測試餐', 1, '', ['加料']); await openMenu(page, 'B 測試店'); await addItem(page, '乙餐');
    await expect(cart(page)).toContainText(/總額.*90/); await readyPickup(page, true); await submit(page);
    const order = await savedOrder(data); expect(order.total).toBe(90n);
    expect(order.suborders.find(suborder => suborder.merchantId === fixture.a.id)).toMatchObject({ discount: 10n, total: 50n });
    expect(order.suborders.find(suborder => suborder.merchantId === fixture.b!.id)).toMatchObject({ discount: 0n, total: 40n });
    await expect(page.getByText(/總額.*90/)).toBeVisible();
});

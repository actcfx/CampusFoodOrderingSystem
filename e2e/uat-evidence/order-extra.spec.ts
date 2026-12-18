// S10 UI evidence for approved AT-30–36, AT-39, AT-46–47.
import { test, expect, signIn, apiUrl } from './fixtures';

const labels: Record<string, string> = { PENDING: '待接單', ACCEPTED: '已接單', READY: '可取餐', PICKED_UP: '已取餐', REJECTED: '已拒單' };
async function fixture(data: any, statuses = ['PENDING', 'PENDING']) {
    const student = await data.student();
    const studentRow = await data.db.studentAccount.findUniqueOrThrow({ where: { studentNumber: 'STU001' } });
    const merchants = [];
    for (let index = 0; index < statuses.length; index += 1) {
        const merchant = await data.merchant(`${String.fromCharCode(65 + index)} 測試店`, `merchant-${index}`);
        const item = await data.item(merchant, { name: `成交餐${index}`, basePrice: index ? 40 : 50, stockQuantity: 18 });
        merchants.push({ ...merchant, item });
    }
    const order = await data.db.order.create({ data: {
        studentAccountId: studentRow.id, total: 110 + (statuses.length - 1) * 40,
        suborders: { create: merchants.map((merchant, index) => ({
            merchantId: merchant.id, status: statuses[index], pickupTime: new Date('2030-01-01T04:30:00Z'),
            discount: index ? 0 : 10, total: index ? 40 : 110,
            lines: { create: { itemId: merchant.item.id, itemNameSnapshot: `成交餐${index}`, basePriceSnapshot: index ? 40 : 50,
                quantity: index ? 1 : 2, note: index ? null : '<b>純文字備註</b>', deductedStockQuantity: index ? 1 : 2,
                selectedOptions: { create: index ? [] : [{ optionNameSnapshot: '成交加料', surchargeSnapshot: 10 }] }
            } }
        })) }
    }, include: { suborders: { include: { lines: { include: { selectedOptions: true } } } } } });
    return { student, merchants, order };
}
async function details(page: any, order: any, role = 'merchant') {
    await page.goto(`/${role}/orders/${order.orderId}`);
    await expect(page.getByRole('main')).toContainText(order.orderId);
}
async function snap(page: any, id: string, name: string) {
    await page.screenshot({ path: `${__dirname}/${id}-${name}.png`, fullPage: true });
}

test('AT-30 legal owned state transitions and terminal UI', async ({ page, data }) => {
    const f = await fixture(data);
    await signIn(page, 'merchant', f.merchants[0].account); await details(page, f.order);
    for (const status of ['ACCEPTED', 'READY', 'PICKED_UP']) {
        await page.getByRole('button', { name: labels[status], exact: true }).click();
        await expect(page.getByText(`目前狀態 ${labels[status]}`, { exact: true })).toBeVisible();
        await snap(page, 'AT-30', status);
    }
    await expect(page.getByRole('button', { name: /^(已接單|已拒單|可取餐|已取餐)$/ })).toHaveCount(0);
    await signIn(page, 'merchant', f.merchants[1].account); await details(page, f.order);
    await page.getByRole('button', { name: '已拒單', exact: true }).click();
    await expect(page.getByText('目前狀態 已拒單', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^(已接單|已拒單|可取餐|已取餐)$/ })).toHaveCount(0);
    await snap(page, 'AT-30', 'REJECTED');
    await signIn(page, 'student', 'STU001'); await details(page, f.order, 'student');
    await expect(page.getByRole('button', { name: /^(已接單|已拒單|可取餐|已取餐)$/ })).toHaveCount(0);
});

for (const [index, original, current, stock, manual, expected] of [
    [0, 'QUANTITY', 'QUANTITY', 8, null, 10],
    [1, 'QUANTITY', 'MANUAL_SOLD_OUT', null, false, null],
    [2, 'QUANTITY', 'QUANTITY', 8, null, 10],
    [3, 'MANUAL_SOLD_OUT', 'MANUAL_SOLD_OUT', null, true, null],
    [4, 'MANUAL_SOLD_OUT', 'QUANTITY', 8, null, 8],
] as const) {
    test(`AT-31 refusal stock restoration table row ${index + 1}`, async ({ page, data }) => {
        const f = await fixture(data);
        const sub = f.order.suborders.find((s: any) => s.merchantId === f.merchants[0].id)!;
        await data.db.orderLine.update({ where: { id: sub.lines[0].id }, data: { deductedStockQuantity: original === 'QUANTITY' ? 2 : 0 } });
        await data.db.item.update({ where: { id: f.merchants[0].item.id }, data: { inventoryMode: current, stockQuantity: stock, manuallySoldOut: manual } });
        const beforeOther = await data.db.item.findUniqueOrThrow({ where: { id: f.merchants[1].item.id } });
        await signIn(page, 'merchant', f.merchants[0].account); await details(page, f.order);
        await page.getByRole('button', { name: '已拒單', exact: true }).click();
        await expect(page.getByText('目前狀態 已拒單', { exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: '已拒單', exact: true })).toHaveCount(0);
        const item = await data.db.item.findUniqueOrThrow({ where: { id: f.merchants[0].item.id } });
        expect(item.stockQuantity).toBe(expected); expect(item.manuallySoldOut).toBe(manual);
        expect(await data.db.item.findUniqueOrThrow({ where: { id: f.merchants[1].item.id } })).toEqual(beforeOther);
        await snap(page, 'AT-31', `row-${index + 1}`);
    });
}

test('AT-33 AT-47 preserved transaction after catalog edit unlisting discount and deletion', async ({ page, data }) => {
    const f = await fixture(data, ['ACCEPTED', 'PENDING']);
    const before = await data.db.order.findUniqueOrThrow({ where: { orderId: f.order.orderId }, include: { suborders: { include: { lines: { include: { selectedOptions: true } } } } } });
    await signIn(page, 'merchant', f.merchants[0].account);
    await page.getByRole('button', { name: '編輯品項', exact: true }).click();
    await page.getByLabel('品項名稱', { exact: true }).fill('修改後餐點');
    await page.getByLabel('基礎單價', { exact: true }).fill('999');
    await page.getByRole('button', { name: '新增選項群組', exact: true }).click();
    await page.getByLabel('選項名稱', { exact: true }).fill('修改後加料');
    await page.getByLabel('加價', { exact: true }).fill('25');
    await page.getByRole('button', { name: '保存品項', exact: true }).click();
    await expect(page.getByRole('heading', { name: '修改後餐點', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '下架', exact: true }).click();
    await expect(page.getByText('已下架', { exact: true })).toBeVisible();
    await page.getByLabel('固定減額', { exact: true }).fill('99');
    await page.getByRole('button', { name: '保存固定減額', exact: true }).click();
    await expect(page.getByText('資料已保存', { exact: true })).toBeVisible();
    await details(page, f.order); await expect(page.getByRole('main')).toContainText('子訂單總額 NT$110');
    await expect(page.getByRole('main')).toContainText('成交餐0'); await snap(page, 'AT-47', 'unchanged-merchant');
    await page.goto('/merchant');
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: '永久刪除', exact: true }).click();
    await expect(page.getByRole('heading', { name: '修改後餐點', exact: true })).toHaveCount(0);
    await details(page, f.order); await page.getByRole('button', { name: '可取餐', exact: true }).click();
    await expect(page.getByText('目前狀態 可取餐', { exact: true })).toBeVisible();
    await snap(page, 'AT-33', 'merchant-after-deletion');
    await signIn(page, 'student', 'STU001'); await details(page, f.order, 'student');
    await expect(page.getByRole('main')).toContainText('整筆訂單總額 NT$150');
    await expect(page.getByRole('main')).toContainText('<b>純文字備註</b>');
    await snap(page, 'AT-33', 'student-after-deletion'); await snap(page, 'AT-47', 'unchanged-student');
    const after = await data.db.order.findUniqueOrThrow({ where: { orderId: f.order.orderId }, include: { suborders: { include: { lines: { include: { selectedOptions: true } } } } } });
    expect(after.total).toBe(before.total);
    for (const sub of before.suborders) {
        const updated = after.suborders.find((s: any) => s.suborderId === sub.suborderId)!;
        expect(updated.lines.map(({ itemId, ...line }: any) => line)).toEqual(sub.lines.map(({ itemId, ...line }: any) => line));
        expect(updated.total).toBe(sub.total); expect(updated.discount).toBe(sub.discount); expect(updated.pickupTime).toEqual(sub.pickupTime);
    }
});

test('AT-34 own order queries and known identifier restrictions', async ({ page, data }) => {
    const f = await fixture(data); await data.student('STU002');
    const other = await data.merchant('C 測試店', 'merchant-c');
    await signIn(page, 'student', 'STU001'); await page.goto('/student/orders');
    await page.getByRole('link', { name: f.order.orderId, exact: true }).click();
    await expect(page.getByRole('main')).toContainText('A 測試店');
    await expect(page.getByRole('main')).toContainText('B 測試店'); await snap(page, 'AT-34', 'owner');
    await signIn(page, 'student', 'STU002'); await page.goto(`/student/orders/${f.order.orderId}`);
    await expect(page.getByRole('alert')).toBeVisible(); await snap(page, 'AT-34', 'other-student');
    await signIn(page, 'merchant', other.account); await page.goto(`/merchant/orders/${f.order.orderId}`);
    await expect(page.getByRole('alert')).toBeVisible(); await snap(page, 'AT-34', 'other-merchant');
    for (const merchant of f.merchants) {
        await signIn(page, 'merchant', merchant.account); await details(page, f.order);
        await expect(page.locator('main > article')).toHaveCount(1);
        await expect(page.getByRole('main')).toContainText(merchant.name);
        await snap(page, 'AT-34', merchant.account);
    }
});

const aggregates: [string[], string][] = [
    [['REJECTED','REJECTED'],'已拒單'], [['PENDING','PENDING'],'送出'], [['PENDING','REJECTED'],'送出'],
    [['ACCEPTED','ACCEPTED'],'製作中'], [['PENDING','ACCEPTED'],'製作中'], [['PENDING','READY'],'製作中'],
    [['PENDING','PICKED_UP'],'製作中'], [['ACCEPTED','READY'],'製作中'], [['ACCEPTED','PICKED_UP'],'製作中'],
    [['ACCEPTED','REJECTED'],'製作中'], [['READY','READY'],'完成'], [['READY','PICKED_UP'],'完成'],
    [['READY','REJECTED'],'完成'], [['PICKED_UP','PICKED_UP'],'已取餐'], [['PICKED_UP','REJECTED'],'已取餐'],
    [['PENDING','READY','REJECTED'],'製作中'], [['READY','PICKED_UP','REJECTED'],'完成']
];
for (const [index, [statuses, expected]] of aggregates.entries()) {
    test(`AT-36 aggregate table row ${index + 1} ${statuses.join('-')}`, async ({ page, data }) => {
        const f = await fixture(data, statuses); await signIn(page, 'student', 'STU001'); await details(page, f.order, 'student');
        await expect(page.getByText(`彙總狀態 ${expected}`, { exact: true })).toBeVisible();
        await page.getByRole('button', { name: '重新整理', exact: true }).click();
        await expect(page.getByText(`彙總狀態 ${expected}`, { exact: true })).toBeVisible();
        await snap(page, 'AT-36', `row-${index + 1}`);
    });
}

for (const original of ['QUANTITY', 'MANUAL_SOLD_OUT']) {
    for (const current of ['QUANTITY', 'MANUAL_SOLD_OUT']) {
        test(`AT-39 pending deletion ${original} to ${current}`, async ({ page, data }) => {
            const f = await fixture(data, ['PENDING']);
            const sub = f.order.suborders[0];
            await data.db.orderLine.update({ where: { id: sub.lines[0].id }, data: { deductedStockQuantity: original === 'QUANTITY' ? 2 : 0 } });
            await data.db.item.update({ where: { id: f.merchants[0].item.id }, data: { inventoryMode: current, stockQuantity: current === 'QUANTITY' ? 8 : null, manuallySoldOut: current === 'QUANTITY' ? null : false } });
            await signIn(page, 'merchant', f.merchants[0].account);
            page.on('dialog', dialog => dialog.accept());
            await page.getByRole('button', { name: '永久刪除', exact: true }).click();
            await expect(page.getByRole('alert')).toBeVisible();
            expect(await data.db.item.count()).toBe(1); await snap(page, 'AT-39', `${original}-${current}-blocked`);
            await page.getByRole('button', { name: '下架', exact: true }).click();
            await expect(page.getByText('已下架', { exact: true })).toBeVisible();
            await details(page, f.order); await page.getByRole('button', { name: '已接單', exact: true }).click();
            await expect(page.getByText('目前狀態 已接單', { exact: true })).toBeVisible();
            await page.goto('/merchant'); await page.getByRole('button', { name: '永久刪除', exact: true }).click();
            await expect(page.locator('main > section').first().locator('article')).toHaveCount(0);
            await details(page, f.order); await expect(page.getByRole('main')).toContainText('成交餐0');
        });
    }
}

test('AT-46 one suborder update and merchant monetary isolation', async ({ page, data }) => {
    const f = await fixture(data);
    await signIn(page, 'merchant', f.merchants[0].account); await details(page, f.order);
    await page.getByRole('button', { name: '已接單', exact: true }).click();
    await expect(page.getByText('目前狀態 已接單', { exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('子訂單總額 NT$110');
    await expect(page.getByRole('main')).not.toContainText('子訂單總額 NT$40'); await snap(page, 'AT-46', 'merchant-a');
    await signIn(page, 'student', 'STU001'); await details(page, f.order, 'student');
    await page.getByRole('button', { name: '重新整理', exact: true }).click();
    await expect(page.getByText('目前狀態 已接單', { exact: true })).toBeVisible();
    await expect(page.getByText('目前狀態 待接單', { exact: true })).toBeVisible(); await snap(page, 'AT-46', 'student');
    await signIn(page, 'merchant', f.merchants[1].account); await details(page, f.order);
    await expect(page.getByRole('main')).toContainText('子訂單總額 NT$40');
    await expect(page.getByRole('main')).not.toContainText('子訂單總額 NT$110'); await snap(page, 'AT-46', 'merchant-b');
});

test('AT-32 disabled merchant management read only and existing order completion', async ({ page, data }) => {
    const f = await fixture(data);
    await f.merchants[0].api.post(`${apiUrl}/merchant/catalog/categories`, { data: { name: '既有分類' } });
    await f.merchants[0].api.put(`${apiUrl}/merchant/catalog/fixed-discount`, { data: { amount: 10 } });
    await data.admin.patch(`${apiUrl}/administration/merchants/${f.merchants[0].id}/deactivate`);
    await signIn(page, 'merchant', f.merchants[0].account);
    await expect(page.getByRole('status')).toContainText('商家已停用');
    await expect(page.getByRole('main')).toContainText('既有分類');
    for (const name of ['新增品項', '編輯品項', '下架', '永久刪除', '編輯分類', '刪除分類']) {
        await expect(page.getByRole('button', { name, exact: true })).toBeDisabled();
    }
    await expect(page.getByRole('button', { name: '保存固定減額', exact: true })).toHaveCount(0);
    await expect(page.getByLabel('分類名稱', { exact: true })).toHaveCount(0);
    await snap(page, 'AT-32', 'readonly');
    await details(page, f.order);
    for (const status of ['已接單', '可取餐', '已取餐']) {
        await page.getByRole('button', { name: status, exact: true }).click();
        await expect(page.getByText(`目前狀態 ${status}`, { exact: true })).toBeVisible();
    }
    await snap(page, 'AT-32', 'existing-order-completed');
});

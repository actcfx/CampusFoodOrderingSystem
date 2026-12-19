// FR-13, FR-21, FR-26, FR-28–FR-30, FR-33 | AT-34, AT-35, AT-46.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: student/merchant query screens and status groups.
import { test, expect, signIn, apiUrl } from './fixtures';

test('AT-35 FR-21 FR-30 FR-33 renders identifiers, snapshots and current-status groups for each role', async ({ page, data }) => {
    const a = await data.merchant(); const b = await data.merchant('B 測試店', 'merchant-b');
    await data.student(); const student = await data.db.studentAccount.findUniqueOrThrow({ where: { studentNumber: 'STU001' } });
    const order = await data.db.order.create({ data: { studentAccountId: student.id, total: 90, suborders: { create: [
    { merchantId: a.id, status: 'PENDING', pickupTime: new Date('2030-01-01T04:30:00Z'), discount: 10, total: 50, lines: { create: { itemNameSnapshot: '甲成交餐', basePriceSnapshot: 50, quantity: 1, note: '<b>甲備註</b>', deductedStockQuantity: 1, selectedOptions: { create: { optionNameSnapshot: '加料', surchargeSnapshot: 10 } } } } },
    { merchantId: b.id, status: 'REJECTED', pickupTime: new Date('2030-01-01T05:00:00Z'), discount: 0, total: 40, lines: { create: { itemNameSnapshot: '乙成交餐', basePriceSnapshot: 40, quantity: 1, note: null, deductedStockQuantity: 1 } } },
    ] } }, include: { suborders: true } });
    const first = order.suborders.find(suborder => suborder.merchantId === a.id)!;
    const rejected = order.suborders.find(suborder => suborder.merchantId === b.id)!;
    await signIn(page, 'student', 'STU001');
    await page.getByRole('link', { name: /我的訂單|訂單清單|查詢訂單/ }).click();
    await page.getByText(order.orderId, { exact: true }).click();
    await expect(page.getByText(order.orderId, { exact: true })).toBeVisible();
    await expect(page.getByText(first.suborderId, { exact: true })).toBeVisible(); await expect(page.getByText(rejected.suborderId, { exact: true })).toBeVisible();
    await expect(page.getByText('<b>甲備註</b>', { exact: true })).toBeVisible(); await expect(page.locator('b')).toHaveCount(0);
    await expect(page.getByText(/整筆.*90/)).toBeVisible(); await expect(page.getByText(/彙總.*送出|整筆.*送出/)).toBeVisible();
    const rejectedGroup = page.locator('section').filter({ has: page.getByRole('heading', { name: '已拒單', exact: true }) });
    await expect(rejectedGroup).toContainText(rejected.suborderId);
    expect((await a.api.patch(`${apiUrl}/merchant/suborders/${first.suborderId}/status`, { data: { status: 'ACCEPTED' } })).ok()).toBe(true);
    await page.reload();
    const acceptedGroup = page.locator('section').filter({ has: page.getByRole('heading', { name: '已接單', exact: true }) });
    await expect(acceptedGroup).toContainText(first.suborderId);
    for (const [merchant, ownId, otherId, ownItem, otherItem] of [[a, first.suborderId, rejected.suborderId, '甲成交餐', '乙成交餐'], [b, rejected.suborderId, first.suborderId, '乙成交餐', '甲成交餐']] as const) {
    await signIn(page, 'merchant', merchant.account);
    await page.getByRole('link', { name: /子訂單|訂單管理|查看訂單/ }).click();
    await page.getByText(ownId, { exact: true }).click();
    await expect(page.getByText(order.orderId, { exact: true })).toBeVisible(); await expect(page.getByText(ownId, { exact: true })).toBeVisible();
    await expect(page.getByText(otherId, { exact: true })).toHaveCount(0); await expect(page.getByText(ownItem, { exact: true })).toBeVisible(); await expect(page.getByText(otherItem, { exact: true })).toHaveCount(0);
    await expect(page.getByText(/整筆總額|彙總狀態/)).toHaveCount(0);
    }
});

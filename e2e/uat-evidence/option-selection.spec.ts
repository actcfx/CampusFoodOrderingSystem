// FR-11 | AT-16 | Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01.
// UML: Student UI, CartLine and per-tab client selection. Browser operations cover both addition and editing.
import { test, expect, signIn, openMenu, cartLines } from './fixtures';

for (const signedIn of [false, true]) {
    test(`AT-16 FR-11 ${signedIn ? 'student' : 'guest'} enforces option limits on add/edit and includes each option once`, async ({ page, data }) => {
    const merchant = await data.merchant();
    await data.item(merchant, { optionGroups: [
        { minimumSelections: 1, maximumSelections: 1, options: [{ name: '必選甲', surcharge: 0 }, { name: '必選乙', surcharge: 10 }] },
        { minimumSelections: 0, maximumSelections: 2, options: [{ name: '配料甲', surcharge: 0 }, { name: '配料乙', surcharge: 5 }, { name: '配料丙', surcharge: 5 }] },
    ] });
    await data.item(merchant, { name: '無選項餐' });
    if (signedIn) { await data.student(); await signIn(page, 'student', 'STU001'); } else await page.goto('/');
    await openMenu(page);
    await page.locator('article').filter({ has: page.getByRole('heading', { name: '測試餐', exact: true }) }).getByRole('button', { name: '加入購物車', exact: true }).click();
    const selection = page.locator('section').filter({ has: page.getByRole('heading', { name: '測試餐 客製化選項', exact: true }) });
    const save = selection.getByRole('button', { name: '保存選擇', exact: true });
    await save.click(); await expect(selection.getByRole('alert')).toBeVisible(); await expect(cartLines(page)).toHaveCount(0);
    await selection.getByLabel(/必選甲/).check(); await selection.getByLabel(/必選乙/).check();
    await save.click(); await expect(cartLines(page)).toHaveCount(0);
    await selection.getByLabel(/必選乙/).uncheck();
    for (const name of ['配料甲', '配料乙', '配料丙']) await selection.getByLabel(new RegExp(name)).check();
    await save.click(); await expect(cartLines(page)).toHaveCount(0);
    await selection.getByLabel(/配料丙/).uncheck(); await selection.getByLabel(/必選甲/).check(); await save.click();
    await expect(cartLines(page)).toHaveCount(1); await expect(cartLines(page).first().getByText('必選甲', { exact: true })).toHaveCount(1);
    await cartLines(page).first().getByRole('button', { name: /修改選項|修改明細|編輯明細/ }).click();
    await selection.getByLabel(/必選甲/).uncheck(); await save.click();
    await expect(selection.getByRole('alert')).toBeVisible(); await expect(cartLines(page).first()).toContainText('必選甲');
    await selection.getByLabel(/必選甲/).check(); await selection.getByLabel(/必選乙/).check(); await save.click();
    await expect(selection.getByRole('alert')).toBeVisible();
    await selection.getByLabel(/必選甲/).uncheck(); await selection.getByLabel(/配料丙/).check(); await save.click();
    await expect(selection.getByRole('alert')).toBeVisible();
    await selection.getByLabel(/配料丙/).uncheck(); await save.click();
    await expect(cartLines(page).first()).toContainText('必選乙'); await expect(cartLines(page).first()).not.toContainText('必選甲');
    await page.locator('article').filter({ has: page.getByRole('heading', { name: '無選項餐', exact: true }) }).getByRole('button', { name: '加入購物車', exact: true }).click();
    await expect(cartLines(page)).toHaveCount(2);
    });
}

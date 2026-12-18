import { test, expect, openMenu, password, signIn, apiUrl } from './fixtures';
import type { Page } from '@playwright/test';

async function capture(page: Page, name: string) {
    await page.screenshot({
        path: __dirname + '/' + name + '.png', fullPage: true,
        mask: [page.locator('input[type=password]')]
    });
}

test('AT-01 duplicate registration and original sign-in', async ({ page, data }) => {
    for (const duplicate of [false, true]) {
        await page.goto('/student/register');
        await page.getByLabel('學號').fill('STU001');
        await page.getByLabel('暱稱').fill('測試學生甲');
        await page.getByLabel('密碼').fill(password('TEST_STUDENT_PASSWORD'));
        await page.getByRole('button', { name: '註冊' }).click();
        await expect(page.getByText(duplicate ? /已存在/ : /帳號已建立/)).toBeVisible();
        await capture(page, duplicate ? 'AT-01-duplicate' : 'AT-01-created');
        await signIn(page, 'student', 'STU001');
        expect(await data.db.studentAccount.count()).toBe(1);
    }
});

test('AT-03 administration access by role', async ({ page, data }) => {
    await data.student();
    await data.merchant();
    for (const role of ['guest', 'student', 'merchant', 'administrator'] as const) {
        if (role !== 'guest') {
            await signIn(page, role, { student: 'STU001', merchant: 'merchant-a', administrator: 'acceptance-admin' }[role]);
        }
        await page.goto('/administration');
        if (role !== 'administrator') {
            await expect(page.getByRole('heading', { name: /管理者.*登入/ })).toBeVisible();
            await expect(page.getByText('保存商家')).toHaveCount(0);
            expect((await page.request.post(apiUrl + '/administration/merchants', { data: {
                account: 'blocked', name: '禁止新增', description: '', initialPassword: password('TEST_MERCHANT_PASSWORD')
            } })).ok()).toBeFalsy();
        } else {
            await page.getByText('編輯', { exact: true }).click();
            await page.getByLabel('簡介').fill('管理者更新');
            await page.getByText('保存商家').click();
            await expect(page.getByText('管理者更新')).toBeVisible();
        }
        await capture(page, 'AT-03-' + role);
    }
});

async function search(page: Page, keyword: string) {
    await page.getByLabel(/搜尋/).fill(keyword);
    await page.getByRole('button', { name: '搜尋', exact: true }).click();
    await expect(page.getByText('載入菜單')).toHaveCount(0);
}

const options = (name: string) => [{ minimumSelections: 1, maximumSelections: 1, options: [{ name, surcharge: 30 }] }];

test('AT-09 full search and closed interval', async ({ page, data }) => {
    const a = await data.merchant();
    for (const basePrice of [40, 50, 60, 70, 80]) {
        await data.item(a, { basePrice, optionGroups: basePrice === 60 ? options('加購') : [] });
    }
    const b = await data.merchant('Blue Campus Kitchen', 'blue');
    await data.item(b, { name: 'Spicy Noodle Bowl' });
    const c = await data.merchant('其他店', 'description');
    await data.db.merchant.update({ where: { id: c.id }, data: { description: '測試餐' } });
    await data.item(c, { name: '其他品項' });
    const d = await data.merchant('停用店', 'inactive');
    await data.item(d);
    await data.item(d, { name: 'Spicy Noodle Bowl' });
    expect((await data.admin.patch(apiUrl + '/administration/merchants/' + d.id + '/deactivate')).ok()).toBeTruthy();
    await page.goto('/');
    for (const sort of ['asc', 'desc', 'range']) {
        await page.getByLabel('品項價格排序').selectOption(sort === 'desc' ? 'desc' : 'asc');
        if (sort === 'range') {
            await page.getByLabel('金額下限').fill('50');
            await page.getByLabel('金額上限').fill('70');
        }
        await search(page, '測試餐');
        const prices = sort === 'range' ? [50, 60, 70] : sort === 'asc' ? [40, 50, 60, 70, 80] : [80, 70, 60, 50, 40];
        await expect(page.locator('.item-grid article p:first-of-type')).toHaveText(prices.map(value => 'NT$' + value + ' · 未分類'));
        await capture(page, 'AT-09-' + sort);
    }
    for (const word of ['A 測試店', '  nOoDlE  ', '  cAmPuS  ', 'ZzzNoMatch']) {
        await page.goto('/');
        await search(page, word);
        const section = page.locator('section').filter({ hasText: '全站搜尋' });
        if (word.includes('nOo')) await expect(section.locator('h3')).toHaveText(['Spicy Noodle Bowl']);
        else await expect(section.getByText(word.includes('cAm') ? 'Blue Campus Kitchen' : word === 'ZzzNoMatch' ? '查無結果' : word, { exact: true })).toBeVisible();
        await capture(page, 'AT-09-search-' + word.trim().charAt(0));
    }
});

test('AT-42 local names and categories', async ({ page, data }) => {
    const a = await data.merchant('Alpha Campus');
    const b = await data.merchant('Beta Campus', 'beta');
    await data.item(b, { name: 'Spicy Noodle Bowl' });
    for (const [name, category] of [['Spicy Noodle Bowl', '主餐'], ['Plain Rice', '配菜'], ['Tea', '']]) {
        const categoryId = category ? (await data.db.category.create({ data: { merchantId: a.id, name: category } })).id : undefined;
        await data.item(a, { name, categoryId, optionGroups: name === 'Plain Rice' ? options('Noodle') : [] });
    }
    for (const [index, word] of ['Alpha Campus', 'Spicy Noodle Bowl', '  aLpHa  ', '  nOoDlE  ', 'ZzzNoMatch', ''].entries()) {
        await page.goto('/');
        await expect(page.getByLabel('分類')).toHaveCount(0);
        await openMenu(page, a.name);
        await expect(page.locator('.item-grid h3')).toHaveCount(3);
        if (!word) await page.getByLabel('分類').selectOption({ label: '主餐' });
        await search(page, word);
        if (index === 4) await expect(page.getByText('查無結果')).toBeVisible();
        else if (index % 2) await expect(page.locator('.item-grid h3')).toHaveText(['Spicy Noodle Bowl']);
        else await expect(page.getByRole('heading', { name: a.name })).toBeVisible();
        await capture(page, 'AT-42-local-' + index);
    }
});

test('AT-24 discount edit and merchant isolation', async ({ page, data }) => {
    const a = await data.merchant();
    const b = await data.merchant('B 測試店', 'shop-b');
    await data.db.merchant.update({ where: { id: b.id }, data: { fixedDiscount: 25 } });
    await signIn(page, 'merchant', a.account);
    for (const amount of [0, 10, 60, 61]) {
        await page.getByLabel('固定減額').fill(String(amount));
        await page.getByText('保存固定減額').click();
        await expect(page.getByText('NT$' + amount, { exact: true })).toBeVisible();
        expect(await data.db.merchant.count({ where: { id: a.id, fixedDiscount: amount } })).toBe(1);
    }
    await a.api.put(apiUrl + '/merchant/catalog/fixed-discount', { data: { merchantId: b.id, amount: 99 } });
    expect((await data.db.merchant.findUniqueOrThrow({ where: { id: b.id } })).fixedDiscount).toBe(25n);
});

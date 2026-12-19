// S10 supplemental UI cases. FR-02–FR-10, FR-18, SC-08.
import { test, expect, signIn, webUrl, password, openMenu } from './fixtures';
import type { Page } from '@playwright/test';
import { writeFileSync, mkdtempSync } from 'node:fs';
const article = (page: Page, name: string) => page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
async function newItem(page: Page, name = '餐', price = '50') {
    await page.getByRole('button', { name: '新增品項', exact: true }).click();
    await page.getByLabel('品項名稱', { exact: true }).fill(name);
    await page.getByLabel('基礎單價', { exact: true }).fill(price);
    await page.getByLabel('庫存模式').selectOption('QUANTITY');
    await page.getByLabel('庫存數量', { exact: true }).fill('20');
}
async function saved(page: Page) {
    await page.getByRole('button', { name: '保存品項', exact: true }).click();
    await expect(page.getByRole('button', { name: '保存品項', exact: true })).toHaveCount(0);
}
async function rejected(page: Page) {
    await page.getByRole('button', { name: '保存品項', exact: true }).click();
    await expect(page.getByRole('button', { name: '保存品項', exact: true })).toBeVisible();
}

test('AT-04 administrator merchant creation boundaries', async ({ data, page, browser }) => {
    await signIn(page, 'administrator', 'acceptance-admin');
    const form = page.locator('form').filter({ has: page.getByLabel('商家名稱', { exact: true }) });
    expect(await form.locator('input,textarea').count()).toBe(4);
    for (let i = 0; i < 2; i++) {
        await form.getByLabel('商家名稱').fill(i ? 'B 測試店' : 'A 測試店');
        await form.getByLabel('登入帳號').fill('shop' + i);
        await form.getByLabel('初始密碼').fill(password('TEST_MERCHANT_PASSWORD'));
        await form.getByLabel('簡介').fill(i ? '介'.repeat(200) : '');
        await form.getByRole('button', { name: '保存商家' }).click();
        await expect(page.getByRole('button', { name: '關閉憑證' })).toBeVisible();
        await page.getByRole('button', { name: '關閉憑證' }).click();
    }
    const shopPage = await browser.newPage();
    await signIn(shopPage, 'merchant', 'shop0');
    await shopPage.close();
    for (const [name, account, description] of [['A 測試店', 'unique', ''], ['unique', 'shop0', ''], ['unique', 'unique', '介'.repeat(201)]]) {
        await form.getByLabel('商家名稱').fill(name);
        await form.getByLabel('登入帳號').fill(account);
        await form.getByLabel('初始密碼').fill(password('TEST_MERCHANT_PASSWORD'));
        await form.getByLabel('簡介').fill(description);
        await form.getByRole('button', { name: '保存商家' }).click();
        await expect(page.getByRole('alert')).toBeVisible();
    }
    for (const label of ['商家名稱', '登入帳號', '初始密碼']) {
        await form.getByLabel('商家名稱').fill('unique');
        await form.getByLabel('登入帳號').fill('unique');
        await form.getByLabel('初始密碼').fill(password('TEST_MERCHANT_PASSWORD'));
        await form.getByLabel('簡介').fill('');
        await form.getByLabel(label).fill('');
        await form.getByRole('button', { name: '保存商家' }).click();
        expect(await data.db.merchant.count()).toBe(2);
    }
});

test('AT-05 merchant editing deactivation and new administrator', async ({ data, page }) => {
    await data.merchant();
    await signIn(page, 'administrator', 'acceptance-admin');
    await article(page, 'A 測試店').getByRole('button', { name: '編輯', exact: true }).click();
    await page.getByLabel('商家名稱').fill('改名店');
    await page.getByLabel('簡介').fill('虛構商家簡介');
    await page.getByRole('button', { name: '保存商家' }).click();
    await page.reload();
    await expect(article(page, '改名店')).toContainText('虛構商家簡介');
    await article(page, '改名店').getByRole('button', { name: '停用' }).click();
    await expect(article(page, '改名店')).toContainText('已停用');
    const form = page.locator('section').filter({ has: page.getByRole('heading', { name: '新增管理者', exact: true }) });
    await form.getByLabel('登入帳號').fill('second-admin');
    await form.getByLabel('密碼', { exact: true }).fill(password('TEST_ADMIN_PASSWORD'));
    await form.getByRole('button', { name: '新增管理者', exact: true }).click();
    await expect(page.getByText('管理者帳號已建立')).toBeVisible();
    await signIn(page, 'administrator', 'second-admin');
    await expect(article(page, '改名店')).toContainText('已停用');
});

test('AT-06 guest merchant ordering with unlisted shops last', async ({ data, page }) => {
    for (const name of ['A', 'B', 'C', 'D', 'E']) {
        const shop = await data.merchant(name + ' 測試店', 'shop-' + name);
        if (['A', 'B'].includes(name)) await data.item(shop);
        if (name === 'E') await data.admin.patch('http://127.0.0.1:3100/api/administration/merchants/' + shop.id + '/deactivate');
    }
    await page.goto(webUrl);
    const shops = page.locator('section').filter({ has: page.getByRole('heading', { name: '商家', exact: true }) });
    await expect(shops.getByRole('button')).toHaveText(['A 測試店', 'B 測試店', 'C 測試店', 'D 測試店']);
    await page.getByLabel('商家名稱排序').selectOption('desc');
    await expect(shops.getByRole('button')).toHaveText(['B 測試店', 'A 測試店', 'D 測試店', 'C 測試店']);
});

test('AT-08 guest menu Unicode and price ordering', async ({ data, page }) => {
    const shop = await data.merchant();
    const ids: string[] = [];
    for (const name of ['B類', 'a類', '餐類']) {
        const response = await shop.api.post('http://127.0.0.1:3100/api/merchant/catalog/categories', { data: { name } });
        ids.push((await response.json()).categoryId);
    }
    for (const [name, price, category] of [['B餐', 70, ids[0]], ['a餐', 30, ids[0]], ['C餐', 50, ids[1]], ['D餐', 90, ids[2]], ['A餐', 10, null]] as const) {
        await data.item(shop, { name, basePrice: price, categoryId: category });
    }
    const hidden = await data.item(shop, { name: '下架餐' });
    await shop.api.patch('http://127.0.0.1:3100/api/merchant/catalog/items/' + hidden.id + '/listing', { data: { listed: false } });
    await page.goto(webUrl);
    await openMenu(page);
    const names = page.locator('article h3');
    await expect(names).toHaveText(['B餐', 'a餐', 'C餐', 'D餐', 'A餐']);
    await page.screenshot({ path: __dirname + "/AT-08-default.png", fullPage: true });
    await page.getByLabel('品項價格排序').selectOption('asc');
    await page.getByRole('button', { name: '搜尋', exact: true }).click();
    await expect(names).toHaveText(['A餐', 'a餐', 'C餐', 'B餐', 'D餐']);
    await page.screenshot({ path: __dirname + "/AT-08-ascending.png", fullPage: true });
    await page.getByLabel('品項價格排序').selectOption('desc');
    await page.getByRole('button', { name: '搜尋', exact: true }).click();
    await expect(names).toHaveText(['D餐', 'B餐', 'C餐', 'a餐', 'A餐']);
    await page.screenshot({ path: __dirname + "/AT-08-descending.png", fullPage: true });
    await data.admin.patch('http://127.0.0.1:3100/api/administration/merchants/' + shop.id + '/deactivate');
    await page.reload();
    await expect(page.getByRole('button', { name: 'A 測試店', exact: true })).toHaveCount(0);
});

test('AT-10 item create edit listing deletion and zero stock', async ({ data, page }) => {
    await data.merchant();
    await signIn(page, 'merchant', 'merchant-a');
    await newItem(page);
    await saved(page);
    await article(page, '餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('品項名稱').fill('新餐');
    await page.getByLabel('基礎單價').fill('60');
    await saved(page);
    await expect(article(page, '新餐')).toContainText('NT$60');
    await article(page, '新餐').getByRole('button', { name: '下架', exact: true }).click();
    await expect(article(page, '新餐')).toContainText('已下架');
    await page.goto(webUrl);
    await openMenu(page);
    await expect(page.getByRole('heading', { name: '新餐', exact: true })).toHaveCount(0);
    await page.goto(webUrl + '/merchant');
    await article(page, '新餐').getByRole('button', { name: '重新上架' }).click();
    await expect(article(page, '新餐')).toContainText('可售');
    page.once('dialog', dialog => dialog.accept());
    await article(page, '新餐').getByRole('button', { name: '永久刪除' }).click();
    await expect(article(page, '新餐')).toHaveCount(0);
    await newItem(page, '零庫存');
    await page.getByLabel('庫存數量').fill('0');
    await saved(page);
    await page.goto(webUrl);
    await openMenu(page);
    await expect(article(page, '零庫存')).toContainText('售罄');
    await expect(article(page, '零庫存').getByRole('button', { name: '加入購物車' })).toBeDisabled();
});

test('AT-11 foreign item and option controls are inaccessible in UI', async ({ data, page }) => {
    const a = await data.merchant();
    const b = await data.merchant('B 測試店', 'merchant-b');
    await data.item(a, { name: '自家餐', optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '自家選項', surcharge: 0 }] }] });
    await data.item(b, { name: '他店餐', optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '他店選項', surcharge: 0 }] }] });
    await signIn(page, 'merchant', 'merchant-a');
    await expect(page.getByText('他店餐')).toHaveCount(0);
    await expect(page.getByText('他店選項')).toHaveCount(0);
    await article(page, '自家餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('選項名稱').fill('編輯選項');
    await page.getByRole('button', { name: '新增選項', exact: true }).click();
    await page.getByLabel('選項名稱').last().fill('新選項');
    await saved(page);
    await article(page, '自家餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByRole('button', { name: '移除群組' }).click();
    await saved(page);
    await expect(article(page, '自家餐')).not.toContainText('編輯選項');
    await article(page, '自家餐').getByRole('button', { name: '下架', exact: true }).click();
    await expect(article(page, '自家餐')).toContainText('已下架');
    await article(page, '自家餐').getByRole('button', { name: '重新上架' }).click();
    await expect(article(page, '自家餐')).toContainText('可售');
    page.once('dialog', dialog => dialog.accept());
    await article(page, '自家餐').getByRole('button', { name: '永久刪除' }).click();
    await expect(article(page, '自家餐')).toHaveCount(0);
});

test('AT-12 name and base price create and edit boundaries', async ({ data, page }) => {
    await data.merchant();
    await signIn(page, 'merchant', 'merchant-a');
    for (const edit of [false, true]) {
        if (!edit) await newItem(page);
        else await article(page, '同名').first().getByRole('button', { name: '編輯品項' }).click();
        for (const [name, price] of [['', '50'], ['名'.repeat(51), '50'], ['名', ''], ['名', '-1']]) {
            await page.getByLabel('品項名稱').fill(name);
            await page.getByLabel('基礎單價').fill(price);
            await rejected(page);
        }
        for (const [name, price] of [['名', '0'], ['名'.repeat(50), '50'], ['同名', '50']]) {
            await page.getByLabel('品項名稱').fill(name);
            await page.getByLabel('基礎單價').fill(price);
            await saved(page);
            await article(page, name).first().getByRole('button', { name: '編輯品項' }).click();
        }
        await page.getByRole('button', { name: '取消', exact: true }).click();
    }
    await newItem(page, '同名');
    await saved(page);
    await expect(page.getByRole('heading', { name: '同名', exact: true })).toHaveCount(2);
});

test('AT-13 exact JPEG PNG image boundaries replacement GIF removal', async ({ data, page }) => {
    const shop = await data.merchant();
    await data.item(shop);
    await signIn(page, 'merchant', 'merchant-a');
    const directory = mkdtempSync('/tmp/campus-s10-images-');
    const base = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 8;
        canvas.height = 8;
        canvas.getContext('2d')!.fillRect(0, 0, 8, 8);
        return { jpeg: canvas.toDataURL('image/jpeg').split(',')[1], png: canvas.toDataURL('image/png').split(',')[1] };
    });
    for (const type of ['jpeg', 'png'] as const) {
        for (const size of [5242879, 5242880, 5242881]) {
            const file = directory + '/' + type + '-' + size + '.' + type;
            const buffer = Buffer.alloc(size);
            Buffer.from(base[type], 'base64').copy(buffer);
            writeFileSync(file, buffer);
            await article(page, '測試餐').getByRole('button', { name: '編輯品項' }).click();
            await page.getByLabel('品項圖片').setInputFiles(file);
            if (size > 5242880) {
                await expect(page.getByRole('alert')).toContainText('JPEG 或 PNG');
                await page.screenshot({ path: __dirname + '/AT-13-' + type + '-over-limit.png', fullPage: true });
                await page.getByRole('button', { name: '取消', exact: true }).click();
            } else {
                await saved(page);
                await expect(article(page, '測試餐').locator('img')).toHaveCount(1);
                expect(await article(page, '測試餐').locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
                await page.screenshot({ path: __dirname + '/AT-13-' + type + '-' + size + '.png', fullPage: true });
            }
        }
    }
    const gif = directory + '/image.gif';
    writeFileSync(gif, Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'));
    await article(page, '測試餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('品項圖片').setInputFiles(gif);
    await expect(page.getByRole('alert')).toContainText('JPEG 或 PNG');
    await page.getByRole('button', { name: '移除圖片', exact: true }).click();
    await saved(page);
    await expect(article(page, '測試餐').getByRole('img', { name: '預設佔位圖' })).toBeVisible();
    await article(page, '測試餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('品項圖片').setInputFiles(directory + '/png-5242879.png');
    await saved(page);
    await article(page, '測試餐').locator('img').evaluate(image => image.dispatchEvent(new Event('error')));
    await expect(article(page, '測試餐').getByRole('img', { name: '預設佔位圖' })).toBeVisible();
});

test('AT-14 category ownership single selection and deletion', async ({ data, page }) => {
    const shop = await data.merchant();
    const other = await data.merchant('B 測試店', 'merchant-b');
    await other.api.post('http://127.0.0.1:3100/api/merchant/catalog/categories', { data: { name: '他店分類' } });
    await data.item(shop);
    await signIn(page, 'merchant', 'merchant-a');
    for (const name of ['自家一', '自家二']) {
        await page.getByLabel('分類名稱').fill(name);
        await page.getByRole('button', { name: '新增分類', exact: true }).click();
        await expect(page.locator('article').filter({ hasText: name }).first()).toBeVisible();
    }
    const category = page.locator('article').filter({ hasText: '自家一' });
    await category.getByRole('button', { name: '編輯分類' }).click();
    await page.getByLabel('分類名稱').fill('自家改');
    await page.getByRole('button', { name: '保存分類' }).click();
    await article(page, '測試餐').getByRole('button', { name: '編輯品項' }).click();
    const select = page.getByRole('combobox', { name: /^分類/ });
    expect(await select.getAttribute('multiple')).toBeNull();
    await expect(select.locator('option', { hasText: '他店分類' })).toHaveCount(0);
    await select.selectOption({ label: '自家二' });
    await select.selectOption({ label: '自家改' });
    await saved(page);
    await article(page, '測試餐').getByRole('button', { name: '編輯品項' }).click();
    await expect(page.getByRole('combobox', { name: /^分類/ }).locator('option:checked')).toHaveText('自家改');
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await page.locator('article').filter({ hasText: '自家改' }).filter({ has: page.getByRole('button', { name: '刪除分類' }) }).getByRole('button', { name: '刪除分類' }).click();
    await expect(article(page, '測試餐')).toContainText('未分類');
});

test('AT-15 explicit inventory mode and target value boundaries', async ({ data, page }) => {
    await data.merchant();
    await signIn(page, 'merchant', 'merchant-a');
    await newItem(page);
    await page.getByLabel('庫存模式').selectOption('');
    await rejected(page);
    await page.getByLabel('庫存模式').selectOption('QUANTITY');
    for (const value of ['', '-1', '0.5']) {
        await page.getByLabel('庫存數量').fill(value);
        await rejected(page);
    }
    await page.getByLabel('庫存數量').fill('0');
    await saved(page);
    await expect(article(page, '餐')).toContainText('售罄');
    await article(page, '餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('庫存數量').fill('4');
    await saved(page);
    await expect(article(page, '餐')).toContainText('可售');
    await article(page, '餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('庫存模式').selectOption('MANUAL_SOLD_OUT');
    await expect(page.getByLabel('可售狀態')).toHaveValue('');
    await rejected(page);
    await page.getByLabel('可售狀態').selectOption('sold-out');
    await saved(page);
    await expect(article(page, '餐')).toContainText('售罄');
    await article(page, '餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('可售狀態').selectOption('sellable');
    await saved(page);
    await expect(article(page, '餐')).toContainText('可售');
    await article(page, '餐').getByRole('button', { name: '編輯品項' }).click();
    await page.getByLabel('庫存模式').selectOption('QUANTITY');
    await expect(page.getByLabel('庫存數量')).toHaveValue('');
    await rejected(page);
    await page.getByLabel('庫存數量').fill('3');
    await saved(page);
    await newItem(page, '手動新餐');
    await page.getByLabel('庫存模式').selectOption('MANUAL_SOLD_OUT');
    await expect(page.getByLabel('可售狀態')).toHaveValue('');
    await rejected(page);
    await page.getByLabel('可售狀態').selectOption('sellable');
    await saved(page);
});

test('AT-22 decimal price surcharge and discount rejection', async ({ data, page }) => {
    await data.merchant();
    await signIn(page, 'merchant', 'merchant-a');
    for (const edit of [false, true]) {
        if (edit) await article(page, '餐').getByRole('button', { name: '編輯品項' }).click();
        else await newItem(page);
        await page.getByLabel('基礎單價').fill('50.5');
        await rejected(page);
        await page.getByLabel('基礎單價').fill('50');
        if (!edit) await page.getByRole('button', { name: '新增選項群組' }).click();
        await page.getByLabel('選項名稱').fill('加購');
        await page.getByLabel('加價', { exact: true }).fill('2.5');
        await rejected(page);
        await page.getByLabel('加價', { exact: true }).fill('2');
        await saved(page);
    }
    await expect(article(page, '餐')).toContainText('NT$50');
    for (const value of ['1.5', '2.5']) {
        await page.getByLabel('固定減額', { exact: true }).fill(value);
        await page.getByRole('button', { name: '保存固定減額' }).click();
        await expect(page.getByRole('alert')).toBeVisible();
    }
    await page.getByLabel('固定減額', { exact: true }).fill('2');
    await page.getByRole('button', { name: '保存固定減額' }).click();
    await expect(page.getByRole('status')).toContainText('資料已保存');
});

test('AT-50 negative discounts rejected on initial and subsequent setting', async ({ data, page }) => {
    await data.merchant();
    await signIn(page, 'merchant', 'merchant-a');
    const discount = page.locator('section').filter({ has: page.getByRole('heading', { name: '固定減額', exact: true }) });
    await expect(discount).toContainText('未設定');
    await page.getByLabel('固定減額', { exact: true }).fill('-1');
    await page.getByRole('button', { name: '保存固定減額' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(discount).toContainText('未設定');
    await page.getByLabel('固定減額', { exact: true }).fill('10');
    await page.getByRole('button', { name: '保存固定減額' }).click();
    await expect(discount).toContainText('NT$10');
    await page.getByLabel('固定減額', { exact: true }).fill('-2');
    await page.getByRole('button', { name: '保存固定減額' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await page.reload();
    await expect(discount).toContainText('NT$10');
});

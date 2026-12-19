// FR-01, FR-02, FR-03, FR-04, FR-32, NFR-01 | AT-01, AT-02, AT-03, AT-07, AT-38.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: three browser role boundaries.
import { test, expect, signIn, password, webUrl, openMenu, apiUrl } from './fixtures';

test('AT-01 FR-01 registers with exactly the three approved fields and can sign in', async ({ page, data }) => {
    await page.goto('/student/register');
    const inputs = await page.locator('form input').evaluateAll(elements => elements.map(element => element.getAttribute('name')).sort());
    expect(inputs).toEqual(['nickname', 'password', 'studentNumber']);
    await page.getByLabel('學號', { exact: true }).fill('STU001');
    await page.getByLabel('暱稱', { exact: true }).fill('測試學生甲');
    await page.getByLabel('密碼', { exact: true }).fill(password('TEST_STUDENT_PASSWORD'));
    await page.getByRole('button', { name: '註冊', exact: true }).click();
    await expect(page.getByRole('status')).toContainText(/建立|成功/);
    await signIn(page, 'student', 'STU001');
    expect(await data.db.studentAccount.count({ where: { studentNumber: 'STU001' } })).toBe(1);
});

test('AT-02 FR-01 FR-32 gives each role its own working login and interface', async ({ page, data }) => {
    const merchant = await data.merchant(); await data.student();
    await signIn(page, 'student', 'STU001'); await expect(page.getByRole('heading', { name: '校園點餐系統', exact: true })).toBeVisible();
    await signIn(page, 'merchant', merchant.account); await expect(page.getByRole('heading', { name: /A 測試店.*商家後台/ })).toBeVisible();
    await signIn(page, 'administrator', 'acceptance-admin'); await expect(page.getByRole('heading', { name: '後台管理系統', exact: true })).toBeVisible();
});

test('AT-03 FR-02 FR-32 blocks administration in guest, student and merchant browsers', async ({ browser, data }) => {
    const merchant = await data.merchant(); await data.student();
    for (const role of ['guest', 'student', 'merchant'] as const) {
    const context = await browser.newContext(); const page = await context.newPage();
    try {
        if (role !== 'guest') await signIn(page, role, role === 'student' ? 'STU001' : merchant.account);
        await page.goto(`${webUrl}/administration`);
        await expect(page.getByRole('button', { name: '保存商家', exact: true })).toHaveCount(0);
        await expect(page.getByRole('heading', { name: /管理者.*登入/ })).toBeVisible();
    } finally { await context.close(); }
    }
});

test('AT-07 FR-03 FR-04 provides both approved empty messages in the browser', async ({ page, data }) => {
    await page.goto('/'); await expect(page.getByText('暫無餐點', { exact: true })).toBeVisible();
    await data.merchant(); await page.reload(); await openMenu(page);
    await expect(page.getByText('該店家已關店', { exact: true })).toBeVisible();
});

test('AT-38 NFR-01 completes an approved function in each role through the web', async ({ page, data }) => {
    const merchant = await data.merchant(); await data.item(merchant); await data.student();
    await signIn(page, 'student', 'STU001'); await openMenu(page);
    await expect(page.getByRole('heading', { name: '測試餐', exact: true })).toBeVisible();
    await signIn(page, 'merchant', merchant.account);
    await page.getByLabel('分類名稱', { exact: true }).fill('網頁測試分類');
    await page.getByRole('button', { name: '新增分類', exact: true }).click();
    await expect(page.getByText('網頁測試分類', { exact: true })).toBeVisible();
    await signIn(page, 'administrator', 'acceptance-admin');
    const merchantCard = page.locator('article').filter({ has: page.getByRole('heading', { name: 'A 測試店', exact: true }) });
    await merchantCard.getByRole('button', { name: '編輯', exact: true }).click();
    await page.getByLabel('簡介', { exact: true }).fill('網頁測試簡介');
    await page.getByRole('button', { name: '保存商家', exact: true }).click();
    await expect(page.getByText('網頁測試簡介', { exact: true })).toBeVisible();
    expect((await data.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).description).toBe('網頁測試簡介');
});

test('AT-09 AT-42 FR-05 FR-09 shows empty-search feedback and keeps category filtering local', async ({ page, data }) => {
    const merchant = await data.merchant(); await data.item(merchant);
    await page.goto('/');
    await page.getByLabel(/搜尋/).fill('ZzzNoMatch'); await page.getByRole('button', { name: /搜尋/ }).click();
    await expect(page.getByText(/查無|沒有符合|無搜尋結果/)).toBeVisible();
    await expect(page.getByLabel(/分類/)).toHaveCount(0);
    await page.goto('/'); await openMenu(page);
    await expect(page.getByLabel(/分類/)).toBeVisible();
    await page.getByLabel(/搜尋/).fill('ZzzNoMatch'); await page.getByRole('button', { name: /搜尋/ }).click();
    await expect(page.getByText(/查無|沒有符合|無搜尋結果/)).toBeVisible();
    expect((await merchant.api.get(`${apiUrl}/merchant/catalog`)).ok()).toBe(true);
});

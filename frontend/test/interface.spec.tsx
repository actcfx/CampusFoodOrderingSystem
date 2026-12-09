// FR-01, FR-02, FR-03, FR-04, FR-08, FR-11, FR-32, NFR-01 | AT-01–AT-03, AT-07, AT-13, AT-16, AT-38.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: role interfaces and Item.image.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from '../src/app';
import { ItemImage } from '../src/catalog-page';

const menu = [{
  itemId: 'fictional-item', merchantId: 'fictional-merchant', name: '測試餐', basePrice: '50', image: null,
  category: null, categoryId: null, listed: true, sellable: true, inventoryMode: 'QUANTITY', stockQuantity: 20, manuallySoldOut: null,
  optionGroups: [
    { optionGroupId: 'required', minimumSelections: 1, maximumSelections: 1, options: [{ optionId: 'a', name: '必選甲', surcharge: '0' }, { optionId: 'b', name: '必選乙', surcharge: '10' }] },
    { optionGroupId: 'optional', minimumSelections: 0, maximumSelections: 2, options: [{ optionId: 'c', name: '配料甲', surcharge: '0' }, { optionId: 'd', name: '配料乙', surcharge: '5' }, { optionId: 'e', name: '配料丙', surcharge: '5' }] },
  ],
}];

function mockApi(responses: Record<string, unknown>) {
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const path = String(input).replace(/^.*\/api/, '');
    return { ok: true, json: async () => responses[path] ?? null };
  }));
}

beforeEach(() => { window.history.replaceState({}, '', '/'); sessionStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('Approved web role and catalog interfaces', () => {
  it('AT-01 FR-01 exposes exactly student number, nickname and password registration fields', () => {
    window.history.replaceState({}, '', '/student/register');
    render(<App />);
    const form = screen.getByRole('button', { name: '註冊', exact: true }).closest('form')!;
    expect([...form.querySelectorAll('input')].map(input => input.name).sort()).toEqual(['nickname', 'password', 'studentNumber']);
    expect((screen.getByLabelText('密碼') as HTMLInputElement).type).toBe('password');
  });

  for (const [path, title, identifier] of [
    ['/student/sign-in', '學生登入', '學號'], ['/merchant/sign-in', '商家後台登入', '帳號'], ['/administration/sign-in', '後台管理系統登入', '帳號'],
  ]) {
    it(`AT-02 FR-01 FR-32 provides the ${title} screen`, () => {
      window.history.replaceState({}, '', path); render(<App />);
      expect(screen.getByRole('heading', { name: title }).textContent).toBe(title);
      expect(screen.getByLabelText(identifier)).toBeTruthy(); expect(screen.getByLabelText('密碼')).toBeTruthy();
      expect((screen.getByRole('button', { name: '登入', exact: true }) as HTMLButtonElement).disabled).toBe(false);
    });
  }

  for (const session of [null, { role: 'student', accountId: 'fictional-student' }, { role: 'merchant', accountId: 'fictional-merchant' }]) {
    it(`AT-03 FR-02 blocks administration for ${session?.role ?? 'guest'}`, async () => {
      mockApi({ '/accounts/session': session }); window.history.replaceState({}, '', '/administration'); render(<App />);
      expect(await screen.findByRole('heading', { name: /管理者.*登入/ })).toBeTruthy();
      expect(screen.queryByRole('button', { name: '保存商家' })).toBeNull();
    });
  }

  it('AT-07 FR-03 FR-04 shows the approved empty-list and closed-menu messages', async () => {
    mockApi({ '/catalog/merchants': [] }); render(<App />);
    expect(await screen.findByText('暫無餐點')).toBeTruthy(); cleanup();
    mockApi({ '/catalog/merchants': [{ merchantId: 'fictional-merchant', name: 'A 測試店' }], '/catalog/merchants/fictional-merchant/menu': [] });
    render(<App />); fireEvent.click(await screen.findByRole('button', { name: 'A 測試店', exact: true }));
    expect(await screen.findByText('該店家已關店')).toBeTruthy();
  });

  it('AT-13 FR-08 shows the default image for missing and failed images', () => {
    const { rerender } = render(<ItemImage image={null} name="測試餐" />);
    expect(screen.getByRole('img', { name: '預設佔位圖' })).toBeTruthy();
    rerender(<ItemImage image="/fictional-image.png" name="測試餐" />);
    fireEvent.error(screen.getByRole('img', { name: '測試餐' }));
    expect(screen.getByRole('img', { name: '預設佔位圖' })).toBeTruthy();
  });

  it('AT-16 FR-11 enforces minimum/maximum selections and permits a valid selection', async () => {
    mockApi({ '/catalog/merchants': [{ merchantId: 'fictional-merchant', name: 'A 測試店' }], '/catalog/merchants/fictional-merchant/menu': menu });
    render(<App />); fireEvent.click(await screen.findByRole('button', { name: 'A 測試店', exact: true }));
    fireEvent.click(await screen.findByRole('button', { name: '加入購物車', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '保存選擇', exact: true }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/必選甲/)); fireEvent.click(screen.getByLabelText(/必選乙/));
    fireEvent.click(screen.getByRole('button', { name: '保存選擇', exact: true }));
    expect(screen.getByRole('heading', { name: '測試餐 客製化選項' })).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/必選乙/));
    for (const name of ['配料甲', '配料乙', '配料丙']) fireEvent.click(screen.getByLabelText(new RegExp(name)));
    fireEvent.click(screen.getByRole('button', { name: '保存選擇', exact: true }));
    expect(screen.getByRole('heading', { name: '測試餐 客製化選項' })).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/配料丙/)); fireEvent.click(screen.getByRole('button', { name: '保存選擇', exact: true }));
    await waitFor(() => {
      const section = screen.getByRole('heading', { name: '購物車', exact: true }).closest('section')!;
      expect(within(section).getByRole('heading', { name: '測試餐', exact: true })).toBeTruthy();
      expect(within(section).getByText('必選甲')).toBeTruthy();
      expect(within(section).queryByText('必選乙')).toBeNull();
    });
  });
});

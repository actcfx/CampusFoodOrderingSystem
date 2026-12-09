// FR-03, FR-04, FR-05, FR-09 | AT-06, AT-08, AT-09, AT-42.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: Catalog, Merchant and Category.
import { AcceptanceSystem, accepted, itemInput } from './support';

describe('Approved public catalog acceptance', () => {
  const system = new AcceptanceSystem();
  beforeAll(() => system.start());
  beforeEach(() => system.reset());
  afterAll(() => system.stop());

  it('AT-06 FR-03 lists active merchants with empty merchants last in both directions', async () => {
    for (const letter of ['A', 'B', 'C', 'D', 'E']) {
      const merchant = await system.merchant(`${letter} 測試店`, `merchant-${letter}`);
      if (letter < 'C') await system.item(merchant.agent);
      if (letter === 'E') accepted(await system.admin.patch(`/api/administration/merchants/${merchant.id}/deactivate`).send());
    }
    for (const [nameSort, expected] of [['asc', ['A 測試店', 'B 測試店', 'C 測試店', 'D 測試店']], ['desc', ['B 測試店', 'A 測試店', 'D 測試店', 'C 測試店']]] as const) {
      const response = await system.agent().get('/api/catalog/merchants').query({ nameSort });
      accepted(response);
      expect(response.body.map((merchant: { name: string }) => merchant.name)).toEqual(expected);
    }
  });

  it('AT-08 FR-04 uses Unicode category/name order, prices, visibility and sellable details', async () => {
    const merchant = await system.merchant();
    const categoryIds = new Map<string, string>();
    for (const name of ['B類', 'a類', '餐類']) {
      const category = await merchant.agent.post('/api/merchant/catalog/categories').send({ name });
      accepted(category); categoryIds.set(name, category.body.categoryId);
    }
    for (const [name, basePrice, category] of [['B餐', 70, 'B類'], ['a餐', 30, 'B類'], ['C餐', 50, 'a類'], ['D餐', 90, '餐類'], ['A餐', 10, null]] as const) {
      await system.item(merchant.agent, itemInput({ name, basePrice, categoryId: category ? categoryIds.get(category) : null }));
    }
    const unlisted = await system.item(merchant.agent, itemInput({ name: '下架餐' }));
    accepted(await merchant.agent.patch(`/api/merchant/catalog/items/${unlisted}/listing`).send({ listed: false }));
    const guest = system.agent();
    const menu = await guest.get(`/api/catalog/merchants/${merchant.id}/menu`);
    accepted(menu);
    expect(menu.body.map((item: { name: string }) => item.name)).toEqual(['B餐', 'a餐', 'C餐', 'D餐', 'A餐']);
    for (const item of menu.body) expect(item).toEqual(expect.objectContaining({ name: expect.any(String), basePrice: expect.any(String), image: null, sellable: true }));
    for (const [priceSort, prices] of [['asc', ['10', '30', '50', '70', '90']], ['desc', ['90', '70', '50', '30', '10']]] as const) {
      const sorted = await guest.get(`/api/catalog/merchants/${merchant.id}/menu`).query({ priceSort });
      accepted(sorted); expect(sorted.body.map((item: { basePrice: string }) => item.basePrice)).toEqual(prices);
    }
    accepted(await system.admin.patch(`/api/administration/merchants/${merchant.id}/deactivate`).send());
    const hidden = await guest.get(`/api/catalog/merchants/${merchant.id}/menu`);
    expect(hidden.status >= 400 || (Array.isArray(hidden.body) && hidden.body.length === 0)).toBe(true);
  });

  it('AT-09 FR-05 searches scoped names with trimmed case-insensitive keywords and inclusive base-price bounds', async () => {
    const a = await system.merchant();
    for (const basePrice of [40, 50, 60, 70, 80]) await system.item(a.agent, itemInput({ basePrice, optionGroups: basePrice === 60 ? [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '加價', surcharge: 30 }] }] : [] }));
    const blue = await system.merchant('Blue Campus Kitchen', 'blue');
    const noodle = await system.item(blue.agent, itemInput({ name: 'Spicy Noodle Bowl' }));
    const descriptionOnly = await system.merchant('描述店', 'description');
    accepted(await system.admin.patch(`/api/administration/merchants/${descriptionOnly.id}`).send({ name: '描述店', description: '測試餐' }));
    const category = await descriptionOnly.agent.post('/api/merchant/catalog/categories').send({ name: '測試餐' });
    await system.item(descriptionOnly.agent, itemInput({ name: '無關品項', categoryId: category.body.categoryId }));
    const disabled = await system.merchant('停用店', 'disabled');
    await system.item(disabled.agent); await system.item(disabled.agent, itemInput({ name: 'Spicy Noodle Bowl' }));
    accepted(await system.admin.patch(`/api/administration/merchants/${disabled.id}/deactivate`).send());
    const guest = system.agent();
    for (const [priceSort, prices] of [['asc', ['40', '50', '60', '70', '80']], ['desc', ['80', '70', '60', '50', '40']]] as const) {
      const result = await guest.get('/api/catalog/search').query({ keyword: '測試餐', priceSort });
      accepted(result); expect(result.body.items.map((item: { basePrice: string }) => item.basePrice)).toEqual(prices);
    }
    const bounded = await guest.get('/api/catalog/search').query({ keyword: '測試餐', minimumPrice: 50, maximumPrice: 70, priceSort: 'asc' });
    expect(bounded.body.items.map((item: { basePrice: string }) => item.basePrice)).toEqual(['50', '60', '70']);
    const merchantName = await guest.get('/api/catalog/search').query({ keyword: 'A 測試店' });
    expect(merchantName.body.merchants.map((merchant: { merchantId: string }) => merchant.merchantId)).toContain(a.id);
    const byItem = await guest.get('/api/catalog/search').query({ keyword: '  nOoDlE  ' });
    expect(byItem.body.items.map((item: { itemId: string }) => item.itemId)).toEqual([noodle]);
    const byMerchant = await guest.get('/api/catalog/search').query({ keyword: '  cAmPuS  ' });
    expect(byMerchant.body.merchants.map((merchant: { merchantId: string }) => merchant.merchantId)).toEqual([blue.id]);
    const empty = await guest.get('/api/catalog/search').query({ keyword: 'ZzzNoMatch' });
    expect(empty.body).toMatchObject({ merchants: [], items: [] });
  });

  it('AT-42 FR-05 FR-09 keeps local keyword/category matching inside one merchant', async () => {
    const a = await system.merchant('Alpha Campus', 'alpha');
    const b = await system.merchant('Beta Campus', 'beta');
    const main = await a.agent.post('/api/merchant/catalog/categories').send({ name: '主餐' });
    const side = await a.agent.post('/api/merchant/catalog/categories').send({ name: '配菜' });
    const noodle = await system.item(a.agent, itemInput({ name: 'Spicy Noodle Bowl', categoryId: main.body.categoryId }));
    await system.item(b.agent, itemInput({ name: 'Spicy Noodle Bowl' }));
    await system.item(a.agent, itemInput({ name: 'Plain Rice', categoryId: side.body.categoryId, optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: 'Noodle', surcharge: 0 }] }] }));
    await system.item(a.agent, itemInput({ name: '未分類餐' }));
    for (const keyword of ['Spicy Noodle Bowl', '  nOoDlE  ']) {
      const result = await system.agent().get(`/api/catalog/merchants/${a.id}/menu`).query({ keyword });
      accepted(result); expect(result.body.map((item: { itemId: string }) => item.itemId)).toEqual([noodle]);
    }
    for (const keyword of ['Alpha Campus', '  aLpHa  ']) {
      const result = await system.agent().get(`/api/catalog/merchants/${a.id}/menu`).query({ keyword });
      accepted(result); expect(result.body).toHaveLength(3);
      expect(result.body.every((item: { merchantId: string }) => item.merchantId === a.id)).toBe(true);
    }
    const filtered = await system.agent().get(`/api/catalog/merchants/${a.id}/menu`).query({ categoryId: main.body.categoryId });
    expect(filtered.body.map((item: { itemId: string }) => item.itemId)).toEqual([noodle]);
    const empty = await system.agent().get(`/api/catalog/merchants/${a.id}/menu`).query({ keyword: 'ZzzNoMatch' });
    expect(empty.body).toEqual([]);
  });
});

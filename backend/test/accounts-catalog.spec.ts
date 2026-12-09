// FR-01, FR-02, FR-06–FR-11, FR-32 | AT-01, AT-03–AT-05, AT-10–AT-16, AT-32, AT-39.
// Approved acceptance.md e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: account stores and Merchant Catalog.
import { AcceptanceSystem, accepted, refused, itemInput, testPassword } from './support';

describe('Approved account and merchant catalog acceptance', () => {
  const system = new AcceptanceSystem();
  beforeAll(() => system.start());
  beforeEach(() => system.reset());
  afterAll(() => system.stop());

  it('AT-01 FR-01 registers once and signs in without another verification step', async () => {
    const student = await system.student();
    const duplicate = await system.agent().post('/api/accounts/students').send({
      studentNumber: 'STU001', nickname: '測試學生乙', password: testPassword('TEST_STUDENT_PASSWORD'),
    });
    refused(duplicate);
    expect(await system.db.studentAccount.count({ where: { studentNumber: 'STU001' } })).toBe(1);
    accepted(await student.agent.post('/api/accounts/students/sign-in').send({ studentNumber: 'STU001', password: testPassword('TEST_STUDENT_PASSWORD') }));
  });

  it('AT-03 FR-02 FR-32 restricts management to the administrator session', async () => {
    const student = await system.student();
    const merchant = await system.merchant();
    for (const agent of [system.agent(), student.agent, merchant.agent]) {
      refused(await agent.post('/api/administration/merchants').send({ name: '拒絕店', account: 'denied', initialPassword: testPassword('TEST_MERCHANT_PASSWORD') }));
      refused(await agent.patch(`/api/administration/merchants/${merchant.id}`).send({ name: '非法修改', description: '' }));
    }
    expect(await system.db.merchant.count()).toBe(1);
    expect((await system.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).name).toBe('A 測試店');
  });

  it('AT-04 FR-02 accepts only valid unique merchant basic information', async () => {
    const valid = { name: 'A 測試店', account: 'merchant-a', initialPassword: testPassword('TEST_MERCHANT_PASSWORD'), description: '' };
    const created = await system.admin.post('/api/administration/merchants').send(valid);
    accepted(created);
    expect(created.body.accountCredentials.account).toBe(valid.account);
    expect(created.body.accountCredentials.password === valid.initialPassword).toBe(true);
    accepted(await system.agent().post('/api/accounts/merchants/sign-in').send({ account: valid.account, password: valid.initialPassword }));
    accepted(await system.admin.post('/api/administration/merchants').send({ ...valid, name: 'B 測試店', account: 'merchant-b', description: '介'.repeat(200) }));
    const invalid = [
      { ...valid, name: '', account: 'missing-name' },
      { ...valid, name: '缺帳號', account: '' },
      { ...valid, name: '缺密碼', account: 'missing-password', initialPassword: '' },
      { ...valid, account: 'duplicate-name' },
      { ...valid, name: '重複帳號' },
      { ...valid, name: '長簡介', account: 'long-description', description: '介'.repeat(201) },
    ];
    for (const information of invalid) refused(await system.admin.post('/api/administration/merchants').send(information));
    expect(await system.db.merchant.count()).toBe(2);
  });

  it('AT-05 FR-02 FR-32 saves merchant changes, deactivation and an additional administrator', async () => {
    const merchant = await system.merchant();
    accepted(await system.admin.patch(`/api/administration/merchants/${merchant.id}`).send({ name: '編輯後店名', description: '虛構簡介' }));
    expect(await system.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).toMatchObject({ name: '編輯後店名', description: '虛構簡介' });
    accepted(await system.admin.patch(`/api/administration/merchants/${merchant.id}/deactivate`).send());
    expect((await system.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).active).toBe(false);
    accepted(await system.admin.post('/api/administration/administrators').send({ account: 'acceptance-second-admin', password: testPassword('TEST_ADMIN_PASSWORD') }));
    const secondAdmin = system.agent();
    accepted(await secondAdmin.post('/api/accounts/administrators/sign-in').send({ account: 'acceptance-second-admin', password: testPassword('TEST_ADMIN_PASSWORD') }));
    accepted(await secondAdmin.post('/api/administration/merchants').send({ name: '新管理者店', account: 'second-admin-merchant', initialPassword: testPassword('TEST_MERCHANT_PASSWORD') }));
  });

  it('AT-10 FR-06 FR-10 persists create, edit, listing and permanent deletion', async () => {
    const merchant = await system.merchant();
    const details = itemInput();
    const id = await system.item(merchant.agent, details);
    expect((await system.db.item.findUniqueOrThrow({ where: { id } })).listed).toBe(true);
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...details, name: '修改餐', basePrice: 70 }));
    expect(await system.db.item.findUniqueOrThrow({ where: { id } })).toMatchObject({ name: '修改餐', basePrice: 70n });
    for (const listed of [false, true]) {
      accepted(await merchant.agent.patch(`/api/merchant/catalog/items/${id}/listing`).send({ listed }));
      expect((await system.db.item.findUniqueOrThrow({ where: { id } })).listed).toBe(listed);
    }
    accepted(await merchant.agent.delete(`/api/merchant/catalog/items/${id}`));
    expect(await system.db.item.findUnique({ where: { id } })).toBeNull();
    const zero = await system.item(merchant.agent, itemInput({ stockQuantity: 0 }));
    expect(await system.db.item.findUniqueOrThrow({ where: { id: zero } })).toMatchObject({ listed: true, stockQuantity: 0 });
  });

  it('AT-11 FR-06 FR-11 keeps another merchant item and option groups unchanged', async () => {
    const a = await system.merchant();
    const b = await system.merchant('B 測試店', 'merchant-b');
    const details = itemInput({ optionGroups: [{ minimumSelections: 1, maximumSelections: 1, options: [{ name: '選項甲', surcharge: 10 }] }] });
    const id = await system.item(b.agent, details);
    const before = await system.db.item.findUniqueOrThrow({ where: { id }, include: { optionGroups: { include: { options: true } } } });
    refused(await a.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...details, name: '越權', optionGroups: [] }));
    for (const listed of [false, true]) refused(await a.agent.patch(`/api/merchant/catalog/items/${id}/listing`).send({ listed }));
    refused(await a.agent.delete(`/api/merchant/catalog/items/${id}`));
    expect(await system.db.item.findUniqueOrThrow({ where: { id }, include: { optionGroups: { include: { options: true } } } })).toEqual(before);
    const own = await system.item(a.agent, details);
    accepted(await a.agent.put(`/api/merchant/catalog/items/${own}`).send({ ...details, optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '替換選項', surcharge: 0 }] }] }));
    accepted(await a.agent.put(`/api/merchant/catalog/items/${own}`).send({ ...details, optionGroups: [] }));
    accepted(await a.agent.delete(`/api/merchant/catalog/items/${own}`));
  });

  it('AT-12 FR-07 validates names and integer prices on both create and edit', async () => {
    const merchant = await system.merchant();
    const id = await system.item(merchant.agent);
    for (const overrides of [{ name: '' }, { name: '餐'.repeat(51) }, { basePrice: -1 }, { basePrice: undefined }]) {
      const details = { ...itemInput(), ...overrides };
      refused(await merchant.agent.post('/api/merchant/catalog/items').send(details));
      refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(details));
    }
    for (const name of ['餐', '餐'.repeat(50)]) {
      for (const basePrice of [0, 20]) {
        const details = itemInput({ name, basePrice });
        await system.item(merchant.agent, details);
        accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(details));
      }
    }
    await system.item(merchant.agent, itemInput({ name: '同名餐' }));
    await system.item(merchant.agent, itemInput({ name: '同名餐' }));
    expect(await system.db.item.count({ where: { merchantId: merchant.id, name: '同名餐' } })).toBe(2);
  });

  it('AT-14 FR-09 maintains own single categories and unclassifies items after deletion', async () => {
    const a = await system.merchant();
    const b = await system.merchant('B 測試店', 'merchant-b');
    const own = await a.agent.post('/api/merchant/catalog/categories').send({ name: '主餐' });
    const other = await b.agent.post('/api/merchant/catalog/categories').send({ name: '別店分類' });
    accepted(own); accepted(other);
    const categoryId = own.body.categoryId;
    const id = await system.item(a.agent, itemInput({ categoryId }));
    accepted(await a.agent.put(`/api/merchant/catalog/categories/${categoryId}`).send({ name: '修改分類' }));
    refused(await a.agent.put(`/api/merchant/catalog/categories/${other.body.categoryId}`).send({ name: '越權分類' }));
    refused(await a.agent.delete(`/api/merchant/catalog/categories/${other.body.categoryId}`));
    refused(await a.agent.put(`/api/merchant/catalog/items/${id}`).send(itemInput({ categoryId: other.body.categoryId })));
    const twoCategories = await a.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), categoryId: [categoryId, other.body.categoryId] });
    refused(twoCategories);
    accepted(await a.agent.delete(`/api/merchant/catalog/categories/${categoryId}`));
    expect(await system.db.item.findUniqueOrThrow({ where: { id } })).toMatchObject({ categoryId: null });
    expect((await system.db.category.findUniqueOrThrow({ where: { id: other.body.categoryId } })).name).toBe('別店分類');
  });

  it('AT-15 FR-10 requires explicit mode values on creation and every switch', async () => {
    const merchant = await system.merchant();
    const invalid = [
      { ...itemInput(), inventoryMode: undefined },
      ...[undefined, -1, 1.5].map(stockQuantity => ({ ...itemInput(), stockQuantity })),
      { ...itemInput(), inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: undefined },
    ];
    for (const details of invalid) refused(await merchant.agent.post('/api/merchant/catalog/items').send(details));
    const id = await system.item(merchant.agent, itemInput({ stockQuantity: 0 }));
    for (const manuallySoldOut of [false, true]) {
      accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(itemInput({ inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut })));
      expect((await system.db.item.findUniqueOrThrow({ where: { id } })).manuallySoldOut).toBe(manuallySoldOut);
    }
    refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), stockQuantity: undefined }));
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(itemInput({ stockQuantity: 3 })));
    refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(itemInput({ inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined })));
  });

  it('AT-16 FR-11 stores required and optional group limits and nonnegative surcharges', async () => {
    const merchant = await system.merchant();
    const groups = [
      { minimumSelections: 1, maximumSelections: 1, options: [{ name: '免費', surcharge: 0 }, { name: '加價', surcharge: 10 }] },
      { minimumSelections: 0, maximumSelections: 2, options: [{ name: '配料甲', surcharge: 5 }, { name: '配料乙', surcharge: 0 }] },
    ];
    const id = await system.item(merchant.agent, itemInput({ optionGroups: groups }));
    const stored = await system.db.optionGroup.findMany({ where: { itemId: id }, include: { options: true } });
    expect(stored.map(group => [group.minimumSelections, group.maximumSelections])).toEqual(expect.arrayContaining([[1, 1], [0, 2]]));
    const negative = itemInput({ optionGroups: [{ ...groups[0], options: [{ name: '負加價', surcharge: -1 }] }] });
    refused(await merchant.agent.post('/api/merchant/catalog/items').send(negative));
    refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(negative));
  });

  it('AT-16 FR-11 rejects invalid guest/student selection payloads including duplicate option IDs', async () => {
    const merchant = await system.merchant();
    const id = await system.item(merchant.agent, itemInput({ optionGroups: [
      { minimumSelections: 1, maximumSelections: 1, options: [{ name: '必選甲', surcharge: 0 }, { name: '必選乙', surcharge: 10 }] },
      { minimumSelections: 0, maximumSelections: 2, options: [{ name: '配料甲', surcharge: 0 }, { name: '配料乙', surcharge: 5 }, { name: '配料丙', surcharge: 5 }] },
    ] }));
    const groups = await system.db.optionGroup.findMany({ where: { itemId: id }, include: { options: true } });
    const required = groups.find(group => group.minimumSelections === 1)!.options;
    const optional = groups.find(group => group.minimumSelections === 0)!.options;
    const student = await system.student();
    for (const agent of [system.agent(), student.agent]) {
      accepted(await agent.post('/api/cart/lines').send({ itemId: id, quantity: 1, selectedOptionIds: [required[0].id] }));
      for (const selectedOptionIds of [[], required.map(option => option.id), [required[0].id, ...optional.map(option => option.id)], [required[0].id, required[0].id]]) {
        refused(await agent.post('/api/cart/lines').send({ itemId: id, quantity: 1, selectedOptionIds }));
      }
    }
    const plain = await system.item(merchant.agent);
    accepted(await system.agent().post('/api/cart/lines').send({ itemId: plain, quantity: 1, selectedOptionIds: [] }));
  });

  it('AT-32 FR-02 FR-06 FR-09 FR-10 FR-11 permits disabled merchant login and read-only catalog', async () => {
    const merchant = await system.merchant();
    const category = await merchant.agent.post('/api/merchant/catalog/categories').send({ name: '主餐' });
    const details = itemInput({ categoryId: category.body.categoryId, optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '選項', surcharge: 10 }] }] });
    const id = await system.item(merchant.agent, details);
    const before = await system.db.item.findUniqueOrThrow({ where: { id }, include: { optionGroups: { include: { options: true } } } });
    accepted(await system.admin.patch(`/api/administration/merchants/${merchant.id}/deactivate`).send());
    accepted(await merchant.agent.post('/api/accounts/merchants/sign-in').send({ account: 'merchant-a', password: testPassword('TEST_MERCHANT_PASSWORD') }));
    accepted(await merchant.agent.get('/api/merchant/catalog'));
    refused(await merchant.agent.post('/api/merchant/catalog/items').send(itemInput()));
    refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...details, optionGroups: [] }));
    for (const listed of [false, true]) refused(await merchant.agent.patch(`/api/merchant/catalog/items/${id}/listing`).send({ listed }));
    refused(await merchant.agent.delete(`/api/merchant/catalog/items/${id}`));
    refused(await merchant.agent.post('/api/merchant/catalog/categories').send({ name: '新分類' }));
    refused(await merchant.agent.put(`/api/merchant/catalog/categories/${category.body.categoryId}`).send({ name: '修改分類' }));
    refused(await merchant.agent.delete(`/api/merchant/catalog/categories/${category.body.categoryId}`));
    refused(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 10 }));
    expect(await system.db.item.findUniqueOrThrow({ where: { id }, include: { optionGroups: { include: { options: true } } } })).toEqual(before);
  });
});

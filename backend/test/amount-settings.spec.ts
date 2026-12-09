// FR-07, FR-18, FR-20 | AT-22, AT-24, AT-50. Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01.
// UML: Item, CustomOption and Merchant.fixedDiscount. Calculated display coverage is in e2e/tests.
import { AcceptanceSystem, accepted, refused, itemInput } from './support';

describe('Approved monetary setting acceptance', () => {
  const system = new AcceptanceSystem();
  beforeAll(() => system.start()); beforeEach(() => system.reset()); afterAll(() => system.stop());

  it('AT-22 FR-07 FR-18 rejects decimal base prices, option surcharges and fixed discounts on create/edit', async () => {
    const merchant = await system.merchant();
    const id = await system.item(merchant.agent);
    for (const details of [itemInput({ basePrice: 1.5 }), itemInput({ optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '小數加價', surcharge: 1.5 }] }] })]) {
      refused(await merchant.agent.post('/api/merchant/catalog/items').send(details));
      refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send(details));
    }
    refused(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 1.5 }));
    accepted(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 10 }));
    refused(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 2.5 }));
    expect((await system.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).fixedDiscount).toBe(10n);
    expect((await system.db.item.findUniqueOrThrow({ where: { id } })).basePrice).toBe(50n);
  });

  it('AT-24 FR-20 updates a single own fixed discount without modifying another merchant', async () => {
    const a = await system.merchant(); const b = await system.merchant('B 測試店', 'merchant-b');
    accepted(await b.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 25 }));
    for (const amount of [0, 10, 60, 61]) {
      accepted(await a.agent.put('/api/merchant/catalog/fixed-discount').send({ amount }));
      expect((await system.db.merchant.findUniqueOrThrow({ where: { id: a.id } })).fixedDiscount).toBe(BigInt(amount));
      expect((await system.db.merchant.findUniqueOrThrow({ where: { id: b.id } })).fixedDiscount).toBe(25n);
    }
    await a.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 99, merchantId: b.id });
    expect((await system.db.merchant.findUniqueOrThrow({ where: { id: b.id } })).fixedDiscount).toBe(25n);
  });

  it('AT-50 SC-08 FR-20 refuses negative discount creation and preserves the prior setting on an invalid edit', async () => {
    const merchant = await system.merchant();
    refused(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: -1 }));
    expect((await system.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).fixedDiscount).toBeNull();
    accepted(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 10 }));
    refused(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: -1 }));
    expect((await system.db.merchant.findUniqueOrThrow({ where: { id: merchant.id } })).fixedDiscount).toBe(10n);
  });
});

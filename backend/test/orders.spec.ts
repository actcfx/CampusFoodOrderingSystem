// FR-06, FR-10, FR-13, FR-20, FR-21, FR-26–FR-30, FR-33 | AT-30–AT-36, AT-39, AT-46, AT-47.
// Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01. UML: Order and Suborder queries/status transitions.
import { AcceptanceSystem, accepted, refused, itemInput } from './support';
import { orderFixture, type Status } from './order-fixture';

describe('Approved existing order acceptance', () => {
  const system = new AcceptanceSystem();
  beforeAll(() => system.start());
  beforeEach(() => system.reset());
  afterAll(() => system.stop());

  it('AT-30 FR-26 permits only owned legal state transitions including terminal states', async () => {
    const fixture = await orderFixture(system);
    const owner = fixture.merchants[0].agent;
    const id = fixture.suborders[0].suborderId;
    for (const agent of [fixture.student.agent, fixture.merchants[1].agent]) refused(await agent.patch(`/api/merchant/suborders/${id}/status`).send({ status: 'ACCEPTED' }));
    const allowed: Record<Status, Status[]> = { PENDING: ['ACCEPTED', 'REJECTED'], ACCEPTED: ['READY'], READY: ['PICKED_UP'], PICKED_UP: [], REJECTED: [] };
    for (const current of Object.keys(allowed) as Status[]) {
      for (const target of Object.keys(allowed) as Status[]) {
        await system.db.suborder.update({ where: { suborderId: id }, data: { status: current } });
        const response = await owner.patch(`/api/merchant/suborders/${id}/status`).send({ status: target });
        if (allowed[current].includes(target)) accepted(response);
        else refused(response);
        expect((await system.db.suborder.findUniqueOrThrow({ where: { suborderId: id } })).status).toBe(allowed[current].includes(target) ? target : current);
      }
    }
  });

  const restorationCases = [
    { label: 'quantity to quantity', original: 'QUANTITY', current: 'QUANTITY', switches: false, deducted: 2, expected: 10 },
    { label: 'quantity to manual', original: 'QUANTITY', current: 'MANUAL_SOLD_OUT', switches: false, deducted: 2, expected: null },
    { label: 'quantity through manual back to quantity', original: 'QUANTITY', current: 'QUANTITY', switches: true, deducted: 2, expected: 10 },
    { label: 'manual remains manual sold out', original: 'MANUAL_SOLD_OUT', current: 'MANUAL_SOLD_OUT', switches: false, deducted: 0, expected: null },
    { label: 'manual to quantity', original: 'MANUAL_SOLD_OUT', current: 'QUANTITY', switches: false, deducted: 0, expected: 8 },
  ] as const;
  for (const scenario of restorationCases) {
    it(`AT-31 FR-10 FR-26 FR-27 restores actual deducted stock using current mode for ${scenario.label}`, async () => {
      const fixture = await orderFixture(system);
      const merchant = fixture.merchants[0];
      const suborder = fixture.suborders[0];
      await system.db.orderLine.update({ where: { id: suborder.lines[0].id }, data: { deductedStockQuantity: scenario.deducted } });
      if (scenario.switches) accepted(await merchant.agent.put(`/api/merchant/catalog/items/${merchant.itemId}`).send(itemInput({ inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false })));
      const settings = scenario.current === 'QUANTITY'
        ? itemInput({ stockQuantity: 8 })
        : itemInput({ inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: scenario.deducted === 0 });
      accepted(await merchant.agent.put(`/api/merchant/catalog/items/${merchant.itemId}`).send(settings));
      const untouchedItem = await system.db.item.findUniqueOrThrow({ where: { id: fixture.merchants[1].itemId } });
      accepted(await merchant.agent.patch(`/api/merchant/suborders/${suborder.suborderId}/status`).send({ status: 'REJECTED' }));
      expect(await system.db.item.findUniqueOrThrow({ where: { id: merchant.itemId } })).toMatchObject({ stockQuantity: scenario.expected });
      if (scenario.current === 'MANUAL_SOLD_OUT') expect((await system.db.item.findUniqueOrThrow({ where: { id: merchant.itemId } })).manuallySoldOut).toBe(scenario.deducted === 0);
      refused(await merchant.agent.patch(`/api/merchant/suborders/${suborder.suborderId}/status`).send({ status: 'REJECTED' }));
      expect((await system.db.item.findUniqueOrThrow({ where: { id: merchant.itemId } })).stockQuantity).toBe(scenario.expected);
      expect(await system.db.item.findUniqueOrThrow({ where: { id: untouchedItem.id } })).toEqual(untouchedItem);
      expect((await system.db.suborder.findUniqueOrThrow({ where: { suborderId: fixture.suborders[1].suborderId } })).status).toBe('PENDING');
    });
  }

  it('AT-32 FR-02 FR-26 allows disabled merchants to finish their existing orders', async () => {
    const fixture = await orderFixture(system);
    const merchant = fixture.merchants[0];
    const id = fixture.suborders[0].suborderId;
    accepted(await system.admin.patch(`/api/administration/merchants/${merchant.id}/deactivate`).send());
    for (const status of ['ACCEPTED', 'READY', 'PICKED_UP']) accepted(await merchant.agent.patch(`/api/merchant/suborders/${id}/status`).send({ status }));
    refused(await merchant.agent.patch(`/api/merchant/suborders/${id}/status`).send({ status: 'REJECTED' }));
    expect((await system.db.suborder.findUniqueOrThrow({ where: { suborderId: id } })).status).toBe('PICKED_UP');
  });

  it('AT-33 FR-06 FR-13 FR-28 preserves every snapshot field through catalog changes and deletion', async () => {
    const fixture = await orderFixture(system, ['ACCEPTED', 'PENDING']);
    const before = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    accepted(before);
    expect(before.body).toMatchObject({ orderId: fixture.order.orderId, total: fixture.order.total.toString() });
    expect(before.body.suborders).toEqual(expect.arrayContaining(fixture.suborders.map((suborder, index) => expect.objectContaining({
      suborderId: suborder.suborderId, merchant: expect.objectContaining({ merchantId: fixture.merchants[index].id }),
      pickupTime: suborder.pickupTime.toISOString(), discount: suborder.discount.toString(), total: suborder.total.toString(),
      lines: [expect.objectContaining({
        itemNameSnapshot: suborder.lines[0].itemNameSnapshot, basePriceSnapshot: suborder.lines[0].basePriceSnapshot.toString(),
        quantity: suborder.lines[0].quantity, note: suborder.lines[0].note,
        selectedOptions: suborder.lines[0].selectedOptions.map(option => ({ optionNameSnapshot: option.optionNameSnapshot, surchargeSnapshot: option.surchargeSnapshot.toString() })),
      })],
    }))));
    const merchant = fixture.merchants[0];
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${merchant.itemId}`).send(itemInput({ name: '改名改價餐', basePrice: 90, optionGroups: [{ minimumSelections: 0, maximumSelections: 1, options: [{ name: '改選項', surcharge: 20 }] }] })));
    accepted(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 25 }));
    accepted(await merchant.agent.delete(`/api/merchant/catalog/items/${merchant.itemId}`));
    const after = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    accepted(after); expect(after.body).toEqual(before.body);
    const own = await merchant.agent.get(`/api/merchant/orders/${fixture.order.orderId}`);
    accepted(own); expect(own.body.suborders[0].lines[0].note).toBe('<b>純文字備註</b>');
    accepted(await merchant.agent.patch(`/api/merchant/suborders/${fixture.suborders[0].suborderId}/status`).send({ status: 'READY' }));
    const updated = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    expect(updated.body.suborders.find((suborder: { suborderId: string }) => suborder.suborderId === fixture.suborders[0].suborderId).status).toBe('READY');
    expect((await system.db.order.findUniqueOrThrow({ where: { orderId: fixture.order.orderId } })).total).toBe(fixture.order.total);
  });

  it('AT-34 FR-29 reads own lists and enforces identity even when an identifier is known', async () => {
    const fixture = await orderFixture(system);
    const otherStudent = await system.student('STU002');
    const unrelated = await system.merchant('無關店', 'unrelated');
    const list = await fixture.student.agent.get('/api/student/orders');
    accepted(list); expect(list.body.map((order: { orderId: string }) => order.orderId)).toContain(fixture.order.orderId);
    refused(await otherStudent.agent.get(`/api/student/orders/${fixture.order.orderId}`));
    refused(await otherStudent.agent.get(`/api/student/orders/${fixture.suborders[0].suborderId}`));
    refused(await unrelated.agent.get(`/api/merchant/orders/${fixture.order.orderId}`));
    refused(await fixture.merchants[0].agent.get(`/api/merchant/orders/${fixture.suborders[1].suborderId}`));
    for (const merchant of fixture.merchants) {
      const own = await merchant.agent.get('/api/merchant/suborders');
      accepted(own); expect(own.body).toHaveLength(1);
      expect(own.body.every((entry: { suborder: { merchant: { merchantId: string } } }) => entry.suborder.merchant.merchantId === merchant.id)).toBe(true);
    }
    accepted(await fixture.merchants[0].agent.patch(`/api/merchant/suborders/${fixture.suborders[0].suborderId}/status`).send({ status: 'ACCEPTED' }));
    const fresh = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    expect(fresh.body.suborders.find((entry: { suborderId: string }) => entry.suborderId === fixture.suborders[0].suborderId).status).toBe('ACCEPTED');
  });

  it('AT-35 FR-21 FR-30 FR-33 groups all visible suborders including rejected and isolates merchant amounts', async () => {
    const fixture = await orderFixture(system, ['PENDING', 'REJECTED', 'READY']);
    const student = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    accepted(student);
    expect(student.body).toMatchObject({ orderId: fixture.order.orderId, total: fixture.order.total.toString(), aggregateStatus: 'IN_PREPARATION' });
    expect(student.body.suborderIdsByStatus).toEqual({ PENDING: [fixture.suborders[0].suborderId], REJECTED: [fixture.suborders[1].suborderId], READY: [fixture.suborders[2].suborderId] });
    for (let index = 0; index < fixture.merchants.length; index += 1) {
      const own = await fixture.merchants[index].agent.get(`/api/merchant/orders/${fixture.order.orderId}`);
      accepted(own);
      expect(own.body.orderId).toBe(fixture.order.orderId);
      expect(own.body.suborders.map((entry: { suborderId: string }) => entry.suborderId)).toEqual([fixture.suborders[index].suborderId]);
      expect(own.body).not.toHaveProperty('total'); expect(own.body).not.toHaveProperty('aggregateStatus');
      expect(own.body.suborderIdsByStatus).toEqual({ [fixture.suborders[index].status]: [fixture.suborders[index].suborderId] });
    }
  });

  const aggregates: [Status[], string][] = [
    [['REJECTED', 'REJECTED'], 'REJECTED'], [['PENDING', 'PENDING'], 'SUBMITTED'], [['PENDING', 'REJECTED'], 'SUBMITTED'],
    [['ACCEPTED', 'ACCEPTED'], 'IN_PREPARATION'], [['PENDING', 'ACCEPTED'], 'IN_PREPARATION'], [['PENDING', 'READY'], 'IN_PREPARATION'],
    [['PENDING', 'PICKED_UP'], 'IN_PREPARATION'], [['ACCEPTED', 'READY'], 'IN_PREPARATION'], [['ACCEPTED', 'PICKED_UP'], 'IN_PREPARATION'],
    [['ACCEPTED', 'REJECTED'], 'IN_PREPARATION'], [['READY', 'READY'], 'COMPLETE'], [['READY', 'PICKED_UP'], 'COMPLETE'],
    [['READY', 'REJECTED'], 'COMPLETE'], [['PICKED_UP', 'PICKED_UP'], 'PICKED_UP'], [['PICKED_UP', 'REJECTED'], 'PICKED_UP'],
    [['PENDING', 'READY', 'REJECTED'], 'IN_PREPARATION'], [['READY', 'PICKED_UP', 'REJECTED'], 'COMPLETE'],
  ];
  for (const [statuses, aggregateStatus] of aggregates) {
    it(`AT-36 FR-33 derives ${aggregateStatus} from ${statuses.join(', ')}`, async () => {
      const fixture = await orderFixture(system, statuses);
      const result = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
      accepted(result); expect(result.body.aggregateStatus).toBe(aggregateStatus);
    });
  }

  for (const original of ['QUANTITY', 'MANUAL_SOLD_OUT'] as const) {
    for (const current of ['QUANTITY', 'MANUAL_SOLD_OUT'] as const) {
      it(`AT-39 FR-06 FR-27 blocks pending-item deletion from ${original} to ${current} including zero actual deduction`, async () => {
        const fixture = await orderFixture(system);
        const merchant = fixture.merchants[0];
        const suborder = fixture.suborders[0];
        await system.db.orderLine.update({ where: { id: suborder.lines[0].id }, data: { deductedStockQuantity: original === 'QUANTITY' ? 2 : 0 } });
        const settings = current === 'QUANTITY' ? itemInput({ stockQuantity: 8 }) : itemInput({ inventoryMode: 'MANUAL_SOLD_OUT', stockQuantity: undefined, manuallySoldOut: false });
        accepted(await merchant.agent.put(`/api/merchant/catalog/items/${merchant.itemId}`).send(settings));
        refused(await merchant.agent.delete(`/api/merchant/catalog/items/${merchant.itemId}`));
        accepted(await merchant.agent.patch(`/api/merchant/catalog/items/${merchant.itemId}/listing`).send({ listed: false }));
        await system.db.suborder.update({ where: { suborderId: suborder.suborderId }, data: { status: 'ACCEPTED' } });
        accepted(await merchant.agent.delete(`/api/merchant/catalog/items/${merchant.itemId}`));
        expect(await system.db.item.findUnique({ where: { id: merchant.itemId } })).toBeNull();
        expect(await system.db.orderLine.findUnique({ where: { id: suborder.lines[0].id } })).toMatchObject({ itemNameSnapshot: merchant.details.name, basePriceSnapshot: 50n, quantity: 2 });
      });
    }
  }

  it('AT-46 SC-04 FR-21 FR-26 FR-29 FR-30 updates only one suborder and limits each merchant to its own amounts', async () => {
    const fixture = await orderFixture(system);
    accepted(await fixture.merchants[0].agent.patch(`/api/merchant/suborders/${fixture.suborders[0].suborderId}/status`).send({ status: 'ACCEPTED' }));
    const student = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    expect(student.body.suborders.find((entry: { suborderId: string }) => entry.suborderId === fixture.suborders[0].suborderId).status).toBe('ACCEPTED');
    expect(student.body.suborders.find((entry: { suborderId: string }) => entry.suborderId === fixture.suborders[1].suborderId).status).toBe('PENDING');
    for (let index = 0; index < fixture.merchants.length; index += 1) {
      const result = await fixture.merchants[index].agent.get(`/api/merchant/orders/${fixture.order.orderId}`);
      accepted(result); expect(result.body.orderId).toBe(fixture.order.orderId);
      expect(result.body.suborders).toHaveLength(1);
      expect(result.body.suborders[0]).toMatchObject({ suborderId: fixture.suborders[index].suborderId, total: index === 0 ? '110' : '40' });
      expect(result.body).not.toHaveProperty('total');
    }
  });

  it('AT-47 SC-05 FR-20 FR-28 preserves transaction prices and totals after later changes', async () => {
    const fixture = await orderFixture(system);
    const before = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    accepted(before); expect(before.body).toMatchObject({ orderId: fixture.order.orderId, total: fixture.order.total.toString() });
    expect(before.body.suborders.find((suborder: { suborderId: string }) => suborder.suborderId === fixture.suborders[0].suborderId)).toMatchObject({ discount: '10', total: '110', lines: [expect.objectContaining({ itemNameSnapshot: fixture.merchants[0].details.name, basePriceSnapshot: '50' })] });
    const merchant = fixture.merchants[0];
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${merchant.itemId}`).send(itemInput({ basePrice: 90 })));
    accepted(await merchant.agent.patch(`/api/merchant/catalog/items/${merchant.itemId}/listing`).send({ listed: false }));
    accepted(await merchant.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 25 }));
    const after = await fixture.student.agent.get(`/api/student/orders/${fixture.order.orderId}`);
    accepted(after); expect(after.body).toEqual(before.body);
  });
});

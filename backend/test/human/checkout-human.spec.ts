import { AcceptanceSystem, accepted, refused, itemInput } from '../support';

const system = new AcceptanceSystem();
beforeAll(() => system.start());
beforeEach(() => system.reset());
afterAll(() => system.stop());
const pickupToday = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10) + 'T23:59';

test('FR-20｜AT-24 小計 60、折扣 10，總額 50', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60 }));
    accepted(await shop.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 10 }));

    const student = await system.student();
    const cart = await student.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    accepted(cart);
    expect(cart.body.amounts.orderTotal).toBe('50');
    expect(cart.body.amounts.merchantAmounts[0].effectiveDiscount).toBe('10');
});

test('FR-20｜AT-24 小計 60、折扣 60，總額 0', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60 }));
    accepted(await shop.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 60 }));

    const student = await system.student();
    const cart = await student.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    accepted(cart);
    expect(cart.body.amounts.orderTotal).toBe('0');
    expect(cart.body.amounts.merchantAmounts[0].effectiveDiscount).toBe('60');
});

test('FR-20｜AT-24 小計 60、折扣 61，總額 60', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60 }));
    accepted(await shop.agent.put('/api/merchant/catalog/fixed-discount').send({ amount: 61 }));

    const student = await system.student();
    const cart = await student.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    accepted(cart);
    expect(cart.body.amounts.orderTotal).toBe('60');
    expect(cart.body.amounts.merchantAmounts[0].effectiveDiscount).toBe('0');
});

test('FR-24｜AT-44 送單成功後建立一張訂單並扣庫存', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60, stockQuantity: 5 }));

    const student = await system.student();
    const cart = await student.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 2,
        selectedOptionIds: [],
    });
    accepted(cart);

    const order = await student.agent.post('/api/student/orders').send({
        confirmationId: 'confirm-1',
        lines: cart.body.lines,
        confirmedAmounts: cart.body.amounts,
        pickupTimes: [{ merchantId: shop.id, pickupTime: pickupToday() }],
    });

    expect(order.body.outcome).toBe('submitted');
    expect(await system.db.order.count()).toBe(1);
    const item = await system.db.item.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.stockQuantity).toBe(3);
});

test('FR-25｜AT-45 重複送出同一次確認只建立一張訂單', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60, stockQuantity: 5 }));

    const student = await system.student();
    const cart = await student.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 2,
        selectedOptionIds: [],
    });
    accepted(cart);

    const pickupTime = pickupToday();
    const order = await student.agent.post('/api/student/orders').send({
        confirmationId: 'confirm-1',
        lines: cart.body.lines,
        confirmedAmounts: cart.body.amounts,
        pickupTimes: [{ merchantId: shop.id, pickupTime }],
    });
    const retry = await student.agent.post('/api/student/orders').send({
        confirmationId: 'confirm-1',
        lines: cart.body.lines,
        confirmedAmounts: cart.body.amounts,
        pickupTimes: [{ merchantId: shop.id, pickupTime }],
    });

    expect(order.body.outcome).toBe('submitted');
    expect(retry.body.outcome).toBe('submitted');
    expect(retry.body.orderId).toBe(order.body.orderId);
    expect(await system.db.order.count()).toBe(1);
    const item = await system.db.item.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.stockQuantity).toBe(3);
});

test('FR-22、FR-24｜AT-26 品項下架後兩人送單都失敗', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60, stockQuantity: 1 }));

    const studentA = await system.student('STU001');
    const studentB = await system.student('STU002');
    const cartA = await studentA.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    const cartB = await studentB.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    accepted(cartA);
    accepted(cartB);

    accepted(await shop.agent.patch('/api/merchant/catalog/items/' + itemId + '/listing').send({ listed: false }));

    const pickupTimes = [{ merchantId: shop.id, pickupTime: pickupToday() }];
    const orderA = await studentA.agent.post('/api/student/orders').send({
        confirmationId: 'confirm-a',
        lines: cartA.body.lines,
        confirmedAmounts: cartA.body.amounts,
        pickupTimes,
    });
    const orderB = await studentB.agent.post('/api/student/orders').send({
        confirmationId: 'confirm-b',
        lines: cartB.body.lines,
        confirmedAmounts: cartB.body.amounts,
        pickupTimes,
    });

    refused(orderA);
    refused(orderB);
    expect(await system.db.order.count()).toBe(0);
    const item = await system.db.item.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.stockQuantity).toBe(1);
});

test('FR-22、FR-24｜AT-26、AT-28 兩人搶最後一份時商家下架不會超賣', async () => {
    const shop = await system.merchant();
    const itemId = await system.item(shop.agent, itemInput({ basePrice: 60, stockQuantity: 1 }));

    const studentA = await system.student('STU001');
    const studentB = await system.student('STU002');
    const cartA = await studentA.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    const cartB = await studentB.agent.post('/api/cart/lines').send({
        itemId,
        quantity: 1,
        selectedOptionIds: [],
    });
    accepted(cartA);
    accepted(cartB);

    const pickupTimes = [{ merchantId: shop.id, pickupTime: pickupToday() }];
    const [listing, orderA, orderB] = await Promise.all([
        shop.agent.patch('/api/merchant/catalog/items/' + itemId + '/listing').send({ listed: false }),
        studentA.agent.post('/api/student/orders').send({
            confirmationId: 'confirm-a',
            lines: cartA.body.lines,
            confirmedAmounts: cartA.body.amounts,
            pickupTimes,
        }),
        studentB.agent.post('/api/student/orders').send({
            confirmationId: 'confirm-b',
            lines: cartB.body.lines,
            confirmedAmounts: cartB.body.amounts,
            pickupTimes,
        }),
    ]);

    accepted(listing);
    const orderCount = await system.db.order.count();
    const item = await system.db.item.findUniqueOrThrow({ where: { id: itemId } });
    const submittedCount = [orderA, orderB].filter(order => order.body.outcome === 'submitted').length;
    expect(orderCount).toBeLessThanOrEqual(1);
    expect(item.stockQuantity).toBe(1 - orderCount);
    expect(submittedCount).toBe(orderCount);
    expect(item.listed).toBe(false);
});

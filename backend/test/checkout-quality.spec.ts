// Source: acceptance.md at e9391946a373bd09a6d1de4caa7ea63b2830ac01.
// FR-11–FR-14, FR-16–FR-25, FR-28 | AT IDs appear beside each test.
// UML: Cart, Order Service and Inventory in sequence-order.
import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { CartLine, CartService, OrderSubmissionService } from '../src/checkout';
import { CatalogService } from '../src/catalog';
import { PrismaService } from '../src/database';

const fixedNow = new Date('2030-06-15T04:00:00Z');
const line = (overrides: Partial<CartLine> = {}): CartLine => ({
    cartLineId: 'line-a', itemId: 'item-a', quantity: 2, selectedOptionIds: ['option-a'], note: '', ...overrides,
});
// These literal amounts come from AT-23, not from the checkout calculation.
const expectedAmounts = (): Parameters<OrderSubmissionService['submit']>[1]['confirmedAmounts'] => ({
    merchantAmounts: [
        { merchantId: 'merchant-a', fixedDiscount: '10', subtotal: '150', effectiveDiscount: '10', total: '140', lines: [
            { cartLineId: 'line-a', baseUnitPrice: '50', addOnAmount: '20', subtotal: '120', selectedOptions: [{ optionId: 'option-a', surcharge: '10' }] },
            { cartLineId: 'line-c', baseUnitPrice: '30', addOnAmount: '0', subtotal: '30', selectedOptions: [] },
        ] },
        { merchantId: 'merchant-b', fixedDiscount: null, subtotal: '40', effectiveDiscount: '0', total: '40', lines: [
            { cartLineId: 'line-b', baseUnitPrice: '40', addOnAmount: '0', subtotal: '40', selectedOptions: [] },
        ] },
    ], orderTotal: '180',
});
const confirmation = () => ({
    confirmationId: 'confirmation-one',
    lines: [line(), line({ cartLineId: 'line-c', itemId: 'item-c', quantity: 1, selectedOptionIds: [] }), line({ cartLineId: 'line-b', itemId: 'item-b', quantity: 1, selectedOptionIds: [] })],
    pickupTimes: [{ merchantId: 'merchant-a', pickupTime: '2030-06-15T12:30' }, { merchantId: 'merchant-b', pickupTime: '2030-06-15T13:00' }],
    confirmedAmounts: expectedAmounts(),
});

let directory: string;
let db: PrismaService;
let cart: CartService;
let orders: OrderSubmissionService;
const oldUrl = process.env.DATABASE_URL;
beforeAll(async () => {
    const credential = process.env.TEST_STUDENT_PASSWORD;
    if (!credential) throw new Error('Set TEST_STUDENT_PASSWORD in the environment.');
    directory = mkdtempSync(resolve(tmpdir(), 'checkout-quality-'));
    process.env.DATABASE_URL = `file:${resolve(directory, 'quality.db')}`;
    const schema = readFileSync(resolve(__dirname, '../prisma/schema.prisma'), 'utf8').replace(/url\s*=\s*"file:[^"]+"/, 'url = env("DATABASE_URL")');
    const schemaPath = resolve(directory, 'schema.prisma');
    writeFileSync(schemaPath, schema);
    execFileSync(process.execPath, [resolve(__dirname, '../node_modules/prisma/build/index.js'), 'db', 'push', '--schema', schemaPath, '--skip-generate'], { stdio: 'pipe', env: process.env });
    db = new PrismaService();
    cart = new CartService(new CatalogService(db));
    orders = new OrderSubmissionService(db);
});
beforeEach(async () => {
    jest.useFakeTimers({ now: fixedNow, doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'performance'] });
    await db.selectedOption.deleteMany();
    await db.orderLine.deleteMany();
    await db.suborder.deleteMany();
    await db.order.deleteMany();
    await db.orderConfirmation.deleteMany();
    await db.customOption.deleteMany();
    await db.optionGroup.deleteMany();
    await db.item.deleteMany();
    await db.merchant.deleteMany();
    await db.studentAccount.deleteMany();
    await db.studentAccount.createMany({ data: ['student-a', 'student-b'].map((id, i) => ({ id, studentNumber: `STU00${i + 1}`, nickname: '測試學生', passwordCredential: process.env.TEST_STUDENT_PASSWORD! })) });
    await db.merchant.createMany({ data: [{ id: 'merchant-a', name: 'A 測試店', active: true, fixedDiscount: 10n }, { id: 'merchant-b', name: 'B 測試店', active: true }] });
    await db.item.create({ data: {
        id: 'item-a', name: '甲餐', merchantId: 'merchant-a', basePrice: 50n, listed: true, inventoryMode: 'QUANTITY', stockQuantity: 5,
        optionGroups: { create: { id: 'group-a', minimumSelections: 1, maximumSelections: 1, options: { create: [{ id: 'option-a', name: '加料', surcharge: 10n }, { id: 'option-other', name: '另一加料', surcharge: 10n }] } } },
    } });
    await db.item.createMany({ data: [
        { id: 'item-c', name: '丙餐', merchantId: 'merchant-a', basePrice: 30n, listed: true, inventoryMode: 'QUANTITY', stockQuantity: 10 },
        { id: 'item-b', name: '乙餐', merchantId: 'merchant-b', basePrice: 40n, listed: true, inventoryMode: 'MANUAL_SOLD_OUT', manuallySoldOut: false },
    ] });
});
afterEach(() => jest.useRealTimers());
afterAll(async () => {
    await db?.$disconnect();
    if (directory) rmSync(directory, { recursive: true, force: true });
    if (oldUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = oldUrl;
});
async function expectNoSale(request: ReturnType<typeof confirmation>) {
    const original = structuredClone(request);
    const stock = await db.item.findMany({ orderBy: { id: 'asc' }, select: { id: true, stockQuantity: true } });
    const result = await orders.submit('student-a', request);
    expect(result).toMatchObject({ outcome: 'failed', reason: expect.any(String) });
    expect((result as { reason: string }).reason.length).toBeGreaterThan(0);
    expect(await db.order.count()).toBe(0);
    expect(await db.suborder.count()).toBe(0);
    expect(await db.item.findMany({ orderBy: { id: 'asc' }, select: { id: true, stockQuantity: true } })).toEqual(stock);
    expect(request).toEqual(original);
}

test('AT-23 AT-43 FR-16 FR-18 FR-19 FR-21 SC-01 calculates the specified breakdown', async () => {
    const result = await cart.getCart(confirmation().lines);
    expect(JSON.parse(JSON.stringify(result.amounts, (_, value) => typeof value === 'bigint' ? value.toString() : value))).toEqual(expectedAmounts());
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(5);
});
test.each([0, 100, 1.5])('AT-17 FR-12 refuses quantity %s and preserves the existing cart', async quantity => {
    const existing = [line()];
    await expect(cart.addLine({ ...line(), quantity }, existing)).rejects.toThrow();
    expect(existing).toEqual([line()]);
});
test.each([1, 5])('AT-17 FR-12 permits quantity %s without reserving stock', async quantity => {
    expect((await cart.addLine({ ...line(), quantity })).lines[0].quantity).toBe(quantity);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(5);
});
test('AT-17 FR-12 permits 99 manually sellable portions with no stock number', async () => {
    expect((await cart.addLine({ itemId: 'item-b', selectedOptionIds: [], quantity: 99 })).lines[0].quantity).toBe(99);
});
test.each(['', '字'.repeat(200), '<b>純文字</b>'])('AT-18 FR-13 retains a valid plain text note (%#)', async note => {
    const request = confirmation();
    request.lines[0].note = note;
    expect(await orders.submit('student-a', request)).toMatchObject({ outcome: 'submitted' });
    expect((await db.orderLine.findFirstOrThrow({ where: { itemId: 'item-a' } })).note).toBe(note);
});
test('AT-18 FR-13 refuses a 201 character note', async () => {
    await expect(cart.addLine({ ...line(), note: '字'.repeat(201) })).rejects.toThrow();
    const request = confirmation();
    request.lines[0].note = '字'.repeat(201);
    await expectNoSale(request);
});
test.each([[[]], [['option-a', 'option-other']], [['option-a', 'option-a']], [['missing-option']]])('AT-16 FR-11 refuses invalid option selections %j', async selectedOptionIds => {
    await expect(cart.addLine({ ...line(), selectedOptionIds })).rejects.toThrow();
    const request = confirmation();
    request.lines[0].selectedOptionIds = selectedOptionIds;
    await expectNoSale(request);
});
test('AT-19 FR-12 FR-14 merges equal additions and separates notes and options', async () => {
    let result = await cart.addLine(line());
    result = await cart.addLine(line(), result.lines);
    expect(result.lines.map(value => value.quantity)).toEqual([4]);
    result = await cart.addLine({ ...line(), quantity: 1, note: '另一備註' }, result.lines);
    result = await cart.addLine({ ...line(), quantity: 1, selectedOptionIds: ['option-other'] }, result.lines);
    expect(result.lines.map(value => value.quantity)).toEqual([4, 1, 1]);
    result = await cart.editLine(result.lines[1].cartLineId, { quantity: 1, selectedOptionIds: ['option-a'], note: '' }, result.lines);
    expect(result.lines).toHaveLength(3);
    result = await cart.removeLine(result.lines[1].cartLineId, result.lines);
    expect(result.lines).toHaveLength(2);
    expect(result.lines[1].selectedOptionIds).toEqual(['option-other']);
});
test('AT-40 FR-12 FR-14 refuses merged and edited quantities above stock without altering valid lines', async () => {
    const existing = [line({ quantity: 3 })];
    await expect(cart.addLine(line({ quantity: 3 }), existing)).rejects.toThrow();
    await expect(cart.editLine('line-a', { quantity: 6, selectedOptionIds: ['option-a'] }, existing)).rejects.toThrow();
    expect(existing).toEqual([line({ quantity: 3 })]);
});
test('AT-49 FR-12 FR-14 SC-07 merges only the first match and preserves both after overflow', async () => {
    let result = await cart.getCart([line({ itemId: 'item-b', selectedOptionIds: [], quantity: 98 }), line({ cartLineId: 'second', itemId: 'item-b', selectedOptionIds: [], quantity: 1, note: '不同' })]);
    result = await cart.editLine('second', { quantity: 1, selectedOptionIds: [], note: '' }, result.lines);
    const addition = { itemId: 'item-b', quantity: 1, selectedOptionIds: [], note: '' };
    result = await cart.addLine(addition, result.lines);
    expect(result.lines.map(value => value.quantity)).toEqual([99, 1]);
    await expect(cart.addLine(addition, result.lines)).rejects.toThrow();
    expect(result.lines.map(value => value.quantity)).toEqual([99, 1]);
});
test.each([null, 0n, 10n, 60n, 61n])('AT-24 FR-20 applies the discount boundary %s and permits submission', async fixedDiscount => {
    await db.merchant.update({ where: { id: 'merchant-a' }, data: { fixedDiscount } });
    const index = [null, 0n, 10n, 60n, 61n].indexOf(fixedDiscount);
    const discounts = ['0', '0', '10', '60', '0'];
    const totals = ['60', '60', '50', '0', '60'];
    const request = confirmation();
    request.lines = [line({ quantity: 1 })];
    request.pickupTimes = request.pickupTimes.slice(0, 1);
    request.confirmedAmounts = { merchantAmounts: [{ merchantId: 'merchant-a', fixedDiscount: fixedDiscount?.toString() ?? null, subtotal: '60', effectiveDiscount: discounts[index], total: totals[index], lines: [{ cartLineId: 'line-a', baseUnitPrice: '50', addOnAmount: '10', subtotal: '60', selectedOptions: [{ optionId: 'option-a', surcharge: '10' }] }] }], orderTotal: totals[index] };
    expect((await cart.getCart(request.lines)).amounts.orderTotal).toBe(BigInt(totals[index]));
    expect(await orders.submit('student-a', request)).toMatchObject({ outcome: 'submitted' });
    expect((await db.order.findFirstOrThrow()).total).toBe(BigInt(totals[index]));
});
test.each(['', '2030-06-15T11:59', '2030-06-15T12:00', '2030-06-16T12:30'])('AT-21 AT-26 FR-17 FR-22 FR-24 rejects invalid pickup %s atomically', async pickupTime => {
    const request = confirmation();
    request.pickupTimes[1].pickupTime = pickupTime;
    await expectNoSale(request);
});
test('AT-21 FR-17 requires a pickup for each merchant', async () => {
    const request = confirmation();
    request.pickupTimes.pop();
    await expectNoSale(request);
});
test('AT-21 FR-17 rechecks a pickup that passed while confirming', async () => {
    const request = confirmation();
    jest.setSystemTime(new Date('2030-06-15T04:31:00Z'));
    await expectNoSale(request);
});
test('AT-21 FR-17 uses the Taipei calendar across UTC midnight', async () => {
    jest.setSystemTime(new Date('2030-06-14T16:05:00Z'));
    const request = confirmation();
    request.pickupTimes[0].pickupTime = '2030-06-14T23:59';
    await expectNoSale(request);
    request.confirmationId = 'valid-midnight';
    request.pickupTimes = [{ merchantId: 'merchant-a', pickupTime: '2030-06-15T00:30' }, { merchantId: 'merchant-b', pickupTime: '2030-06-15T00:40' }];
    expect(await orders.submit('student-a', request)).toMatchObject({ outcome: 'submitted' });
});
test.each(['disabled', 'unlisted', 'zero-stock', 'manual-sold-out', 'deleted', 'missing-option', 'insufficient-stock'])('AT-26 AT-32 FR-22 FR-24 fails the entire order when %s', async change => {
    if (change === 'disabled') await db.merchant.update({ where: { id: 'merchant-a' }, data: { active: false } });
    if (change === 'unlisted') await db.item.update({ where: { id: 'item-a' }, data: { listed: false } });
    if (change === 'zero-stock') await db.item.update({ where: { id: 'item-a' }, data: { stockQuantity: 0 } });
    if (change === 'manual-sold-out') await db.item.update({ where: { id: 'item-b' }, data: { manuallySoldOut: true } });
    if (change === 'deleted') await db.item.delete({ where: { id: 'item-a' } });
    if (change === 'missing-option') await db.customOption.delete({ where: { id: 'option-a' } });
    if (change === 'insufficient-stock') await db.item.update({ where: { id: 'item-a' }, data: { stockQuantity: 1 } });
    await expectNoSale(confirmation());
});
test('AT-44 FR-16 FR-17 FR-24 SC-02 persists one complete order and merchant snapshots', async () => {
    const result = await orders.submit('student-a', confirmation());
    expect(result).toMatchObject({ outcome: 'submitted', orderId: expect.any(String) });
    const saved = await db.order.findFirstOrThrow({ include: { suborders: { orderBy: { merchantId: 'asc' }, include: { lines: { include: { selectedOptions: true } } } } } });
    expect(saved).toMatchObject({ orderId: (result as { orderId: string }).orderId, studentAccountId: 'student-a', total: 180n });
    expect(saved.suborders).toHaveLength(2);
    expect(saved.suborders[0]).toMatchObject({ merchantId: 'merchant-a', discount: 10n, total: 140n, status: 'PENDING', pickupTime: new Date('2030-06-15T04:30:00Z') });
    expect(saved.suborders[1]).toMatchObject({ merchantId: 'merchant-b', discount: 0n, total: 40n, status: 'PENDING', pickupTime: new Date('2030-06-15T05:00:00Z') });
    expect(saved.suborders[0].lines).toEqual(expect.arrayContaining([expect.objectContaining({ itemNameSnapshot: '甲餐', basePriceSnapshot: 50n, quantity: 2, deductedStockQuantity: 2, selectedOptions: [expect.objectContaining({ optionNameSnapshot: '加料', surchargeSnapshot: 10n })] })]));
    expect(saved.suborders[1].lines[0].deductedStockQuantity).toBe(0);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(3);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-c' } })).stockQuantity).toBe(9);
});
test('AT-44 FR-24 SC-02 aggregates stock across different notes before any deduction', async () => {
    const request = confirmation();
    request.lines[0].quantity = 3;
    request.lines.push(line({ cartLineId: 'extra', quantity: 3, note: '不同' }));
    await expectNoSale(request);
});
test.each(['base', 'option', 'discount', 'ineffective-discount'])('AT-27 FR-20 FR-23 requires a fresh confirmation after %s changes', async change => {
    const request = confirmation();
    if (change === 'base') await db.item.update({ where: { id: 'item-a' }, data: { basePrice: 55n } });
    if (change === 'option') await db.customOption.update({ where: { id: 'option-a' }, data: { surcharge: 15n } });
    if (change === 'discount') await db.merchant.update({ where: { id: 'merchant-a' }, data: { fixedDiscount: 20n } });
    if (change === 'ineffective-discount') {
        request.confirmedAmounts.merchantAmounts[1].fixedDiscount = '50';
        await db.merchant.update({ where: { id: 'merchant-b' }, data: { fixedDiscount: 60n } });
    }
    const result = await orders.submit('student-a', request);
    expect(result).toMatchObject({ outcome: 'requires_confirmation' });
    expect(await db.order.count()).toBe(0);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(5);
    if (result.outcome !== 'requires_confirmation') throw new Error('Expected updated amounts');
    const expectedTotal = { base: '190', option: '190', discount: '170', 'ineffective-discount': '180' }[change];
    expect(result.amounts.orderTotal).toBe(expectedTotal);
    const expectedField = { base: result.amounts.merchantAmounts[0].lines[0].baseUnitPrice, option: result.amounts.merchantAmounts[0].lines[0].selectedOptions?.[0].surcharge, discount: result.amounts.merchantAmounts[0].fixedDiscount, 'ineffective-discount': result.amounts.merchantAmounts[1].fixedDiscount }[change];
    expect(expectedField).toBe({ base: '55', option: '15', discount: '20', 'ineffective-discount': '60' }[change]);
    request.confirmationId = 'confirmation-after-change';
    request.confirmedAmounts = result.amounts as ReturnType<typeof expectedAmounts>;
    expect(await orders.submit('student-a', request)).toMatchObject({ outcome: 'submitted' });
});
test('AT-29 AT-45 FR-25 SC-03 returns one saved result for concurrent retries and after a lost response', async () => {
    const request = confirmation();
    const results = await Promise.all([orders.submit('student-a', request), orders.submit('student-a', request)]);
    expect(results[0]).toMatchObject({ outcome: 'submitted' });
    expect(results[1]).toEqual(results[0]);
    expect(await orders.submit('student-a', structuredClone(request))).toEqual(results[0]);
    expect(await db.order.count()).toBe(1);
    expect(await db.suborder.count()).toBe(2);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(3);
    request.confirmationId = 'new-confirmation';
    request.lines[0].quantity = 1;
    request.confirmedAmounts.merchantAmounts[0].lines[0].addOnAmount = '10';
    request.confirmedAmounts.merchantAmounts[0].lines[0].subtotal = '60';
    request.confirmedAmounts.merchantAmounts[0].subtotal = '90';
    request.confirmedAmounts.merchantAmounts[0].total = '80';
    request.confirmedAmounts.orderTotal = '120';
    expect(await orders.submit('student-a', request)).toMatchObject({ outcome: 'submitted' });
    expect(await db.order.count()).toBe(2);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(2);
});
test('AT-28 FR-24 sells the final portion to only one concurrent student', async () => {
    await db.item.update({ where: { id: 'item-a' }, data: { stockQuantity: 1 } });
    const request = confirmation();
    request.lines[0].quantity = 1;
    request.confirmedAmounts.merchantAmounts[0].lines[0].addOnAmount = '10';
    request.confirmedAmounts.merchantAmounts[0].lines[0].subtotal = '60';
    request.confirmedAmounts.merchantAmounts[0].subtotal = '90';
    request.confirmedAmounts.merchantAmounts[0].total = '80';
    request.confirmedAmounts.orderTotal = '120';
    const results = await Promise.all([orders.submit('student-a', request), orders.submit('student-b', { ...request, confirmationId: 'other-student' })]);
    expect(results.filter(result => result.outcome === 'submitted')).toHaveLength(1);
    expect(results.filter(result => result.outcome === 'failed')).toHaveLength(1);
    expect(await db.order.count()).toBe(1);
    expect(await db.suborder.count()).toBe(2);
    expect((await db.item.findUniqueOrThrow({ where: { id: 'item-a' } })).stockQuantity).toBe(0);
});

// FR-01, FR-06, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18,
// FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-27, FR-28, FR-31
// UML: Cart, CartLine, Order and Suborder; UC_Cart and UC_Submit;
// sequence-order Cart, Order Service and Inventory; activity-order.
// AT-16–AT-29, AT-40, AT-41, AT-43–AT-45, AT-48, AT-49.
import { BadRequestException, Body, Controller, Delete, Get, Injectable, Param, Post, Put, Query, Req } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { AccountsService, SessionRequest } from './accounts';
import { CatalogService, validateItemOptions } from './catalog';
import { Prisma } from '@prisma/client';
import { PrismaService } from './database';
import { Amount, addAmounts, amountJson, compareAmounts, discountedAmount, exactAmount, multiplyAmount, sameAmount } from './amounts';

interface CartLineSelection {
  quantity: number;
  selectedOptionIds: string[];
  note?: string;
}

export interface CartLine extends CartLineSelection {
  cartLineId: string;
  itemId: string;
}

// FR-15: browser tab storage owns the cart; server operations use supplied contents only.
export interface Cart {
  lines: CartLine[];
}

interface LineAmount<T = Amount> {
  baseUnitPrice: T;
  addOnAmount: T;
  subtotal: T;
  selectedOptions?: { optionId: string; surcharge: T }[];
}

interface AmountBreakdown<T = Amount> {
  merchantAmounts: {
    merchantId: string;
    fixedDiscount?: T | null;
    lines: ({ cartLineId: string } & LineAmount<T>)[];
    subtotal: T;
    effectiveDiscount: T;
    total: T;
  }[];
  orderTotal: T;
}

interface CartContents extends Cart {
  amounts: AmountBreakdown;
}

interface SubmitOrder extends Cart {
  confirmationId: string;
  pickupTimes: { merchantId: string; pickupTime: string }[];
  confirmedAmounts: AmountBreakdown<string>;
}

type SubmissionFailure = { outcome: 'failed'; reason: string };
type AmountChange = { outcome: 'requires_confirmation'; amounts: AmountBreakdown<string> };

type FirstSubmissionResult = { outcome: 'submitted'; orderId: string } | SubmissionFailure;
type SubmissionResult = FirstSubmissionResult | AmountChange;

interface StockQuantity {
  itemId: string;
  quantity: number;
}

// FR-10, FR-22, FR-24, FR-27 | UML: Inventory in sequence-order and sequence-suborders.
export interface Inventory {
  checkAvailability(lines: readonly CartLine[]): Promise<{ available: boolean }>;
  deductQuantityModeStock(quantities: readonly StockQuantity[]): Promise<void>;
  restoreEligibleQuantityModeStock(suborderId: string): Promise<void>;
}

// FR-17, FR-22–FR-25 | UML: Merchant Catalog revalidation and Order Service in sequence-order.
export interface OrderSubmissionOperations {
  revalidate(cart: Cart, confirmation: SubmitOrder): Promise<{ outcome: 'valid' } | SubmissionFailure | AmountChange>;
  createOrderAndDeductStock(
    studentAccountId: string,
    cart: Cart,
    confirmation: SubmitOrder,
  ): Promise<FirstSubmissionResult>;
  findResultForConfirmation(studentAccountId: string, confirmationId: string): Promise<FirstSubmissionResult | null>;
}

@Injectable()
export class CartService {
  constructor(private readonly catalog: CatalogService) {}

  async getCart(lines: CartLine[] = []): Promise<CartContents> {
    if (!Array.isArray(lines)) throw new BadRequestException('購物車資料無效');
    const merchantAmounts: AmountBreakdown['merchantAmounts'] = [];
    for (const line of lines) {
      this.validateLine(line);
      if (typeof line.itemId !== 'string' || !line.itemId || typeof line.cartLineId !== 'string' || !line.cartLineId) {
        throw new BadRequestException('購物車明細識別碼無效');
      }
      const item = await this.catalog.cartItem(line.itemId, line.selectedOptionIds);
      if (item.inventoryMode === 'QUANTITY' && line.quantity > (item.stockQuantity ?? 0)) {
        throw new BadRequestException('數量超過可用庫存');
      }
      const surcharge = item.optionGroups.flatMap(group => group.options)
        .filter(option => line.selectedOptionIds.includes(option.optionId)).reduce<Amount>((sum, option) => addAmounts(sum, option.surcharge), 0n);
      let merchant = merchantAmounts.find(value => value.merchantId === item.merchantId);
      if (!merchant) {
        merchant = { merchantId: item.merchantId, fixedDiscount: item.fixedDiscount, lines: [], subtotal: 0n, effectiveDiscount: 0n, total: 0n };
        merchantAmounts.push(merchant);
      }
      const subtotal = multiplyAmount(addAmounts(item.basePrice, surcharge), line.quantity);
      merchant.lines.push({ cartLineId: line.cartLineId, baseUnitPrice: item.basePrice, addOnAmount: multiplyAmount(surcharge, line.quantity), subtotal,
        selectedOptions: item.optionGroups.flatMap(group => group.options).filter(option => line.selectedOptionIds.includes(option.optionId))
          .map(option => ({ optionId: option.optionId, surcharge: option.surcharge })),
      });
      merchant.subtotal = addAmounts(merchant.subtotal, subtotal);
      merchant.effectiveDiscount = item.fixedDiscount !== null && compareAmounts(item.fixedDiscount, merchant.subtotal) <= 0 ? item.fixedDiscount : 0n;
      merchant.total = discountedAmount(merchant.subtotal, merchant.effectiveDiscount);
    }
    return { lines, amounts: { merchantAmounts, orderTotal: merchantAmounts.reduce<Amount>((sum, merchant) => addAmounts(sum, merchant.total), 0n) } };
  }

  private validateLine(line: CartLineSelection) {
    if (!line || typeof line !== 'object' || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) {
      throw new BadRequestException('數量須為 1 至 99 的整數');
    }
    if (!Array.isArray(line.selectedOptionIds) || line.selectedOptionIds.some(id => typeof id !== 'string')) {
      throw new BadRequestException('選項資料無效');
    }
    if (line.note !== undefined && (typeof line.note !== 'string' || Array.from(line.note).length > 200)) {
      throw new BadRequestException('備註限 200 字純文字');
    }
  }

  async addLine(line: Omit<CartLine, 'cartLineId'>, existing: CartLine[] = []): Promise<CartContents> {
    this.validateLine(line);
    if (typeof line.itemId !== 'string' || !line.itemId) throw new BadRequestException('品項識別碼無效');
    if (!Array.isArray(existing)) throw new BadRequestException('購物車資料無效');
    await this.catalog.validateSelection(line.itemId, line.selectedOptionIds);
    const lines = existing.map(value => ({ ...value }));
    const matching = lines.find(value => value.itemId === line.itemId && (value.note ?? '') === (line.note ?? '')
      && value.selectedOptionIds.length === line.selectedOptionIds.length
      && value.selectedOptionIds.every(id => line.selectedOptionIds.includes(id)));
    if (matching) matching.quantity += line.quantity;
    else lines.push({ ...line, cartLineId: randomUUID() });
    return this.getCart(lines);
  }

  async editLine(cartLineId: string, selection: CartLineSelection, existing: CartLine[] = []): Promise<CartContents> {
    this.validateLine(selection);
    if (!Array.isArray(existing)) throw new BadRequestException('購物車資料無效');
    const line = existing.find(value => value.cartLineId === cartLineId);
    if (!line) throw new BadRequestException('請提供此分頁的購物車明細');
    return this.getCart(existing.map(value => value.cartLineId === cartLineId ? { ...value, ...selection } : value));
  }

  removeLine(cartLineId: string, existing: CartLine[] = []): Promise<CartContents> {
    if (!Array.isArray(existing)) throw new BadRequestException('購物車資料無效');
    return this.getCart(existing.filter(value => value.cartLineId !== cartLineId));
  }

  clearAfterSubmission(): void {
    // FR-15: successful submission clears the browser tab's cart in the client.
  }
}

@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart(@Query('lines') serialized?: string) {
    let lines: CartLine[] = [];
    if (serialized) {
      try { lines = JSON.parse(serialized); }
      catch { throw new BadRequestException('購物車資料無效'); }
    }
    return this.cart.getCart(lines);
  }

  @Post('lines')
  addLine(@Body() body: Omit<CartLine, 'cartLineId'> & { lines?: CartLine[] }) {
    const { lines, itemId, quantity, selectedOptionIds, note } = body;
    return this.cart.addLine({ itemId, quantity, selectedOptionIds, note }, lines);
  }

  @Put('lines/:cartLineId')
  editLine(@Param('cartLineId') cartLineId: string, @Body() selection: CartLineSelection & { lines?: CartLine[] }) {
    const { lines, quantity, selectedOptionIds, note } = selection;
    return this.cart.editLine(cartLineId, { quantity, selectedOptionIds, note }, lines);
  }

  @Delete('lines/:cartLineId')
  removeLine(@Param('cartLineId') cartLineId: string, @Body('lines') lines?: CartLine[]) {
    return this.cart.removeLine(cartLineId, lines);
  }
}

// FR-17: datetime-local values are interpreted in Taipei, independent of the server timezone.
function pickupInstant(value: string, now: Date): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/.test(value)) return null;
  const calendar = value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?/)![0];
  const calendarTime = new Date(`${calendar.length === 16 ? `${calendar}:00` : calendar}Z`);
  if (!Number.isFinite(calendarTime.getTime()) || calendarTime.toISOString().slice(0, calendar.length) !== calendar) return null;
  const time = new Date(/[Zz]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}+08:00`);
  const taipeiDay = (date: Date) => new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (!Number.isFinite(time.getTime()) || time <= now || taipeiDay(time) !== taipeiDay(now)) return null;
  return time;
}

type CheckoutItem = Prisma.ItemGetPayload<{
  include: { merchant: true; optionGroups: { include: { options: true } } };
}>;

@Injectable()
export class OrderSubmissionService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(studentAccountId: string, confirmation: SubmitOrder): Promise<SubmissionResult> {
    if (!confirmation || typeof confirmation.confirmationId !== 'string' || !confirmation.confirmationId.trim()
      || confirmation.confirmationId.length > 200) throw new BadRequestException('送單確認識別碼無效');
    const requestHash = createHash('sha256').update(JSON.stringify({
      lines: confirmation.lines, pickupTimes: confirmation.pickupTimes, confirmedAmounts: confirmation.confirmedAmounts,
    }, amountJson)).digest('hex');
    const where = { studentAccountId_confirmationId: { studentAccountId, confirmationId: confirmation.confirmationId } };
    const previous = await this.prisma.orderConfirmation.findUnique({ where });
    if (previous) return previous.requestHash === requestHash
      ? JSON.parse(previous.result) : { outcome: 'failed', reason: '確認內容已變更，請重新確認送單' };
    try {
      return await this.prisma.$transaction(async transaction => {
        // Acquire SQLite's writer lock before reading stock. The unique key also serializes retries.
        await transaction.orderConfirmation.create({ data: {
          studentAccountId, confirmationId: confirmation.confirmationId, requestHash, result: '',
        } });
        const result = await this.createOrder(transaction, studentAccountId, confirmation);
        await transaction.orderConfirmation.update({ where, data: { result: JSON.stringify(result, amountJson) } });
        return result;
      }, { maxWait: 10000, timeout: 10000 });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const saved = await this.prisma.orderConfirmation.findUnique({ where });
        if (saved) return saved.requestHash === requestHash
          ? JSON.parse(saved.result) : { outcome: 'failed', reason: '確認內容已變更，請重新確認送單' };
      }
      if (error instanceof BadRequestException) return { outcome: 'failed', reason: error.message };
      throw error;
    }
  }

  private async createOrder(transaction: Prisma.TransactionClient, studentAccountId: string, confirmation: SubmitOrder): Promise<SubmissionResult> {
    const lines = this.validateOrderInput(confirmation);
    if ('outcome' in lines) return lines;
    const items = await transaction.item.findMany({ where: { id: { in: lines.map(line => line.itemId) } },
      include: { merchant: true, optionGroups: { include: { options: true } } } });
    const itemById = new Map(items.map(item => [item.id, item]));
    const stock = new Map<string, number>();
    const amounts = this.calculateOrderAmounts(lines, itemById, stock);
    if ('outcome' in amounts) return amounts;
    const pickupTimes = this.preparePickupTimesAndTotals(confirmation, amounts);
    if ('outcome' in pickupTimes) return pickupTimes;
    // Compare every selected price and the configured discount, even if the final total is unchanged.
    const confirmed = confirmation.confirmedAmounts;
    const unchanged = isSameBreakdown(confirmed, amounts);
    if (!unchanged) {
      const confirmedAmounts: AmountBreakdown<string> = JSON.parse(JSON.stringify(amounts, amountJson));
      return { outcome: 'requires_confirmation', amounts: confirmedAmounts };
    }
    await this.deductStock(transaction, stock);
    const order = await this.persistOrder(transaction, studentAccountId, lines, itemById, amounts, pickupTimes);
    return { outcome: 'submitted', orderId: order.orderId };
  }

  private validateOrderInput(confirmation: SubmitOrder): CartLine[] | SubmissionFailure {
    const fail = (reason: string): SubmissionFailure => ({ outcome: 'failed', reason });
    if (!Array.isArray(confirmation.lines) || confirmation.lines.length === 0) return fail('購物車沒有明細');
    if (!Array.isArray(confirmation.pickupTimes)) return fail('請為每家商家填寫取餐時間');
    const lines = confirmation.lines;
    if (confirmation.pickupTimes.some(value => !value || typeof value.merchantId !== 'string' || typeof value.pickupTime !== 'string')) return fail('取餐時間資料無效');
    const confirmedInput = confirmation.confirmedAmounts;
    if (confirmedInput !== undefined) {
      if (!confirmedInput || !Array.isArray(confirmedInput.merchantAmounts)) return fail('確認金額資料無效');
      for (const merchant of confirmedInput.merchantAmounts) {
        if (!merchant || typeof merchant.merchantId !== 'string' || !Array.isArray(merchant.lines)) return fail('確認金額資料無效');
        for (const line of merchant.lines) {
          if (!line || typeof line.cartLineId !== 'string' || !Array.isArray(line.selectedOptions)) return fail('確認明細金額資料無效');
          for (const option of line.selectedOptions) {
            if (!option || typeof option.optionId !== 'string') return fail('確認選項金額資料無效');
            try { exactAmount(option.surcharge); } catch { return fail('確認選項金額資料無效'); }
          }
        }
      }
    }
    const ids = new Set<string>();
    for (const line of lines) {
      if (!line || typeof line.itemId !== 'string' || !line.itemId || typeof line.cartLineId !== 'string'
        || !line.cartLineId || ids.has(line.cartLineId)) return fail('購物車明細識別碼無效');
      ids.add(line.cartLineId);
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) return fail('數量須為 1 至 99 的整數');
      if (line.note !== undefined && (typeof line.note !== 'string' || Array.from(line.note).length > 200)) return fail('備註限 200 字純文字');
    }
    return lines;
  }

  private calculateOrderAmounts(
    lines: CartLine[],
    itemById: Map<string, CheckoutItem>,
    stock: Map<string, number>,
  ): AmountBreakdown | SubmissionFailure {
    const fail = (reason: string): SubmissionFailure => ({ outcome: 'failed', reason });
    const amounts: AmountBreakdown = { merchantAmounts: [], orderTotal: 0n };
    for (const line of lines) {
      const item = itemById.get(line.itemId);
      if (!item) return fail('品項已永久刪除');
      if (!item.merchant.active) return fail('商家已停用');
      if (!item.listed) return fail('品項已下架');
      if (item.inventoryMode === 'MANUAL_SOLD_OUT' && item.manuallySoldOut !== false) return fail('品項已售完');
      try { validateItemOptions(item, line.selectedOptionIds); }
      catch (error) { if (error instanceof BadRequestException) return fail(error.message); throw error; }
      if (item.inventoryMode === 'QUANTITY') stock.set(item.id, (stock.get(item.id) ?? 0) + line.quantity);
      const selectedOptions = item.optionGroups.flatMap(group => group.options)
        .filter(option => line.selectedOptionIds.includes(option.id))
        .map(option => ({ optionId: option.id, surcharge: option.surcharge })).sort((a, b) => a.optionId.localeCompare(b.optionId));
      const surcharge = selectedOptions.reduce<Amount>((sum, option) => addAmounts(sum, option.surcharge), 0n);
      let merchant = amounts.merchantAmounts.find(value => value.merchantId === item.merchantId);
      if (!merchant) {
        merchant = { merchantId: item.merchantId,
          fixedDiscount: item.merchant.fixedDiscount,
          lines: [], subtotal: 0n, effectiveDiscount: 0n, total: 0n };
        amounts.merchantAmounts.push(merchant);
      }
      const basePrice = item.basePrice;
      const subtotal = multiplyAmount(addAmounts(basePrice, surcharge), line.quantity);
      merchant.lines.push({ cartLineId: line.cartLineId, baseUnitPrice: basePrice, selectedOptions, addOnAmount: multiplyAmount(surcharge, line.quantity), subtotal });
      merchant.subtotal = addAmounts(merchant.subtotal, subtotal);
    }
    for (const [itemId, quantity] of stock) {
      if (quantity > (itemById.get(itemId)!.stockQuantity ?? 0)) return fail('同品項合計數量超過可用庫存，庫存不足');
    }
    return amounts;
  }

  private preparePickupTimesAndTotals(confirmation: SubmitOrder, amounts: AmountBreakdown): Map<string, Date> | SubmissionFailure {
    const fail = (reason: string): SubmissionFailure => ({ outcome: 'failed', reason });
    const pickupTimes = new Map<string, Date>();
    const now = new Date();
    for (const merchant of amounts.merchantAmounts) {
      const selections = confirmation.pickupTimes.filter(value => value?.merchantId === merchant.merchantId);
      const pickup = selections.length === 1 ? pickupInstant(selections[0].pickupTime, now) : null;
      if (!pickup) return fail('每家商家的取餐時間須為台北時區當日且仍在未來');
      pickupTimes.set(merchant.merchantId, pickup);
      const discount = merchant.fixedDiscount;
      merchant.effectiveDiscount = discount !== null && discount !== undefined && compareAmounts(discount, merchant.subtotal) <= 0 ? discount : 0n;
      merchant.total = discountedAmount(merchant.subtotal, merchant.effectiveDiscount);
      amounts.orderTotal = addAmounts(amounts.orderTotal, merchant.total);
    }
    return pickupTimes;
  }

  private async deductStock(transaction: Prisma.TransactionClient, stock: Map<string, number>): Promise<void> {
    for (const [itemId, quantity] of stock) {
      const deducted = await transaction.item.updateMany({ where: {
        id: itemId, inventoryMode: 'QUANTITY', listed: true, merchant: { active: true }, stockQuantity: { gte: quantity },
      }, data: { stockQuantity: { decrement: quantity } } });
      if (deducted.count !== 1) throw new BadRequestException('庫存不足，請調整購物車後重新確認');
    }
  }

  private async persistOrder(
    transaction: Prisma.TransactionClient,
    studentAccountId: string,
    lines: CartLine[],
    itemById: Map<string, CheckoutItem>,
    amounts: AmountBreakdown,
    pickupTimes: Map<string, Date>,
  ): Promise<{ orderId: string }> {
    return transaction.order.create({ data: {
      studentAccountId, total: amounts.orderTotal,
      suborders: { create: amounts.merchantAmounts.map(merchant => {
        return {
          merchantId: merchant.merchantId, pickupTime: pickupTimes.get(merchant.merchantId)!,
          discount: merchant.effectiveDiscount, total: merchant.total,
          lines: { create: lines.filter(line => itemById.get(line.itemId)!.merchantId === merchant.merchantId).map(line => {
            const item = itemById.get(line.itemId)!;
            return { itemId: item.id, itemNameSnapshot: item.name,
              basePriceSnapshot: item.basePrice,
              quantity: line.quantity, note: line.note ?? null, deductedStockQuantity: item.inventoryMode === 'QUANTITY' ? line.quantity : 0,
              selectedOptions: { create: item.optionGroups.flatMap(group => group.options)
                .filter(option => line.selectedOptionIds.includes(option.id))
                .map(option => {
                  return { optionNameSnapshot: option.name, surchargeSnapshot: option.surcharge };
                }) },
            };
          }) },
        };
      }) },
    } });
  }
}

@Controller('student/orders')
export class OrderSubmissionController {
  constructor(private readonly orders: OrderSubmissionService, private readonly accounts: AccountsService) {}

  @Post()
  submit(@Req() request: SessionRequest, @Body() confirmation: SubmitOrder) {
    const student = this.accounts.requireRole(request, 'student');
    return this.orders.submit(student.accountId, confirmation);
  }
}
function isSameBreakdown(confirmed: AmountBreakdown<string>, amounts: AmountBreakdown<bigint>) {
  return confirmed && sameAmount(confirmed.orderTotal, amounts.orderTotal)
    && Array.isArray(confirmed.merchantAmounts) && confirmed.merchantAmounts.length === amounts.merchantAmounts.length
    && amounts.merchantAmounts.every(merchant => {
      const old = confirmed.merchantAmounts.find(value => value.merchantId === merchant.merchantId);
      return isSameMerchantAmount(old, merchant);
    });
}

function isSameMerchantAmount(old: { merchantId: string; fixedDiscount?: string | null | undefined; lines: ({ cartLineId: string; } & LineAmount<string>)[]; subtotal: string; effectiveDiscount: string; total: string; } | undefined, merchant: { merchantId: string; fixedDiscount?: bigint | null | undefined; lines: ({ cartLineId: string; } & LineAmount<bigint>)[]; subtotal: bigint; effectiveDiscount: bigint; total: bigint; }): unknown {
  return old && (merchant.fixedDiscount === null ? old.fixedDiscount === null : sameAmount(old.fixedDiscount, merchant.fixedDiscount!))
    && sameAmount(old.subtotal, merchant.subtotal)
    && sameAmount(old.effectiveDiscount, merchant.effectiveDiscount) && sameAmount(old.total, merchant.total)
    && Array.isArray(old.lines) && old.lines.length === merchant.lines.length
    && merchant.lines.every(line => {
      const oldLine = old.lines.find(value => value.cartLineId === line.cartLineId);
      return isSameLine(oldLine, line);
    });
}

function isSameLine(oldLine: ({ cartLineId: string; } & LineAmount<string>) | undefined, line: { cartLineId: string; } & LineAmount<bigint>): unknown {
  return oldLine && sameAmount(oldLine.baseUnitPrice, line.baseUnitPrice) && sameAmount(oldLine.addOnAmount, line.addOnAmount)
    && sameAmount(oldLine.subtotal, line.subtotal) && Array.isArray(oldLine.selectedOptions)
    && oldLine.selectedOptions.length === line.selectedOptions!.length
    && line.selectedOptions!.every(option => oldLine.selectedOptions!.some(value => value.optionId === option.optionId && sameAmount(value.surcharge, option.surcharge)));
}


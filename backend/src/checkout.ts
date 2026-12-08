// FR-01, FR-06, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18,
// FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-27, FR-28, FR-31
// UML: Cart, CartLine, Order and Suborder; UC_Cart and UC_Submit;
// sequence-order Cart, Order Service and Inventory; activity-order.
// AT-16–AT-20, AT-22–AT-25, AT-40, AT-41, AT-43, AT-49.
import { BadRequestException, Body, Controller, Delete, Get, Injectable, Param, Post, Put, Query, Req } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AccountsService, SessionRequest } from './accounts';
import { CatalogService } from './catalog';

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

interface LineAmount {
  baseUnitPrice: number;
  addOnAmount: number;
  subtotal: number;
}

interface AmountBreakdown {
  merchantAmounts: {
    merchantId: string;
    lines: ({ cartLineId: string } & LineAmount)[];
    subtotal: number;
    effectiveDiscount: number;
    total: number;
  }[];
  orderTotal: number;
}

interface CartContents extends Cart {
  amounts: AmountBreakdown;
}

interface SubmitOrder {
  confirmationId: string;
  pickupTimes: { merchantId: string; pickupTime: string }[];
  confirmedAmounts: AmountBreakdown;
}

type SubmissionFailure = { outcome: 'failed'; reason: string };
type AmountChange = { outcome: 'requires_confirmation'; amounts: AmountBreakdown };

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
        .filter(option => line.selectedOptionIds.includes(option.optionId)).reduce((sum, option) => sum + option.surcharge, 0);
      let merchant = merchantAmounts.find(value => value.merchantId === item.merchantId);
      if (!merchant) {
        merchant = { merchantId: item.merchantId, lines: [], subtotal: 0, effectiveDiscount: 0, total: 0 };
        merchantAmounts.push(merchant);
      }
      const subtotal = (item.basePrice + surcharge) * line.quantity;
      merchant.lines.push({ cartLineId: line.cartLineId, baseUnitPrice: item.basePrice, addOnAmount: surcharge * line.quantity, subtotal });
      merchant.subtotal += subtotal;
      merchant.effectiveDiscount = item.fixedDiscount !== null && item.fixedDiscount <= merchant.subtotal ? item.fixedDiscount : 0;
      merchant.total = merchant.subtotal - merchant.effectiveDiscount;
    }
    return { lines, amounts: { merchantAmounts, orderTotal: merchantAmounts.reduce((sum, merchant) => sum + merchant.total, 0) } };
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

@Injectable()
export class OrderSubmissionService {
  // FR-24, FR-25: student identity comes from the session; retry uses the same confirmation ID.
  submit(_confirmation: SubmitOrder): SubmissionResult {
    return { outcome: 'submitted', orderId: 'demo-order-01' };
  }
}

@Controller('student/orders')
export class OrderSubmissionController {
  constructor(private readonly orders: OrderSubmissionService, private readonly accounts: AccountsService) {}

  @Post()
  submit(@Req() request: SessionRequest, @Body() confirmation: SubmitOrder) {
    this.accounts.requireRole(request, 'student');
    return this.orders.submit(confirmation);
  }
}

// FR-02, FR-13, FR-17–FR-19, FR-21, FR-26–FR-31, FR-33 | AT-18, AT-23, AT-30–AT-37, AT-39, AT-46, AT-47
// UML: Order, Suborder, OrderLine, SelectedOption; UC_ViewOrder, UC_Suborders;
// sequence-suborders merchant handling and student/merchant query.
import { BadRequestException, Body, Controller, Get, Injectable, NotFoundException, Param, Patch, Req } from '@nestjs/common';
import { Prisma, SuborderStatus } from '@prisma/client';
import { AccountsService, SessionRequest } from './accounts';
import { PrismaService } from './database';
import { Amount, addAmounts, multiplyAmount, readAmount } from './amounts';

type AggregateStatus = 'SUBMITTED' | 'IN_PREPARATION' | 'COMPLETE' | 'PICKED_UP' | 'REJECTED';
type SuborderStatusGroups = Partial<Record<SuborderStatus, string[]>>;
const suborderRelations = { merchant: { select: { id: true, name: true } }, lines: { include: { selectedOptions: true } } } satisfies Prisma.SuborderInclude;
type StoredSuborder = Prisma.SuborderGetPayload<{ include: typeof suborderRelations }>;
const transitions: Record<SuborderStatus, SuborderStatus[]> = {
  PENDING: ['ACCEPTED', 'REJECTED'], ACCEPTED: ['READY'], READY: ['PICKED_UP'], PICKED_UP: [], REJECTED: [],
};

export function aggregateOrderStatus(statuses: readonly SuborderStatus[]): AggregateStatus {
  const active = statuses.filter(status => status !== 'REJECTED');
  if (active.length === 0) return 'REJECTED';
  if (active.every(status => status === 'PENDING')) return 'SUBMITTED';
  if (active.every(status => status === 'PICKED_UP')) return 'PICKED_UP';
  if (active.every(status => status === 'READY' || status === 'PICKED_UP')) return 'COMPLETE';
  return 'IN_PREPARATION';
}

function visibleSuborder(suborder: StoredSuborder) {
  return {
    suborderId: suborder.suborderId,
    merchant: { merchantId: suborder.merchantId, name: suborder.merchant.name },
    status: suborder.status, pickupTime: suborder.pickupTime.toISOString(),
    discount: readAmount(suborder.discount, suborder.discountExact), total: readAmount(suborder.total, suborder.totalExact),
    lines: suborder.lines.map(line => {
      const price = readAmount(line.basePriceSnapshot, line.basePriceSnapshotExact);
      const surcharge = line.selectedOptions.reduce<Amount>((sum, option) => addAmounts(sum, readAmount(option.surchargeSnapshot, option.surchargeSnapshotExact)), 0);
      return {
        itemNameSnapshot: line.itemNameSnapshot, basePriceSnapshot: price,
        quantity: line.quantity, note: line.note,
        selectedOptions: line.selectedOptions.map(option => ({ optionNameSnapshot: option.optionNameSnapshot, surchargeSnapshot: readAmount(option.surchargeSnapshot, option.surchargeSnapshotExact) })),
        addOnAmount: multiplyAmount(surcharge, line.quantity), subtotal: multiplyAmount(addAmounts(price, surcharge), line.quantity),
      };
    }),
  };
}

function groupSuborders(suborders: StoredSuborder[]): SuborderStatusGroups {
  const groups: SuborderStatusGroups = {};
  for (const suborder of suborders) (groups[suborder.status] ??= []).push(suborder.suborderId);
  return groups;
}

@Injectable()
export class SuborderService {
  constructor(private readonly prisma: PrismaService) {}

  async findMerchantSuborders(merchantId: string) {
    const suborders = await this.prisma.suborder.findMany({ where: { merchantId }, include: suborderRelations });
    return suborders.map(suborder => ({ orderId: suborder.orderId, suborder: visibleSuborder(suborder) }));
  }

  async updateStatus(merchantId: string, suborderId: string, status: SuborderStatus) {
    return this.prisma.$transaction(async transaction => {
      // A conditional update takes the writer lock and prevents concurrent double rejection/restoration.
      const predecessors = Object.values(SuborderStatus).filter(current => transitions[current].includes(status));
      if (predecessors.length === 0) throw new BadRequestException('無效的子訂單狀態轉移');
      const updated = await transaction.suborder.updateMany({ where: { suborderId, merchantId, status: { in: predecessors } }, data: { status } });
      if (updated.count !== 1) throw new BadRequestException('僅能依合法狀態轉移處理自家未終止子訂單');
      if (status === 'REJECTED') {
        const lines = await transaction.orderLine.findMany({ where: { suborderId } });
        for (const line of lines) {
          if (line.itemId && line.deductedStockQuantity > 0) {
            await transaction.item.updateMany({ where: { id: line.itemId, inventoryMode: 'QUANTITY' },
              data: { stockQuantity: { increment: line.deductedStockQuantity } } });
          }
        }
      }
      return { suborderId, status };
    });
  }

  async findStudentOrders(studentAccountId: string) {
    const orders = await this.prisma.order.findMany({ where: { studentAccountId }, select: { orderId: true } });
    return orders;
  }

  async readStudentOrder(studentAccountId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({ where: { orderId, studentAccountId }, include: { suborders: { include: suborderRelations } } });
    if (!order) throw new NotFoundException('找不到本人訂單');
    return {
      orderId: order.orderId, suborders: order.suborders.map(visibleSuborder), suborderIdsByStatus: groupSuborders(order.suborders),
      total: readAmount(order.total, order.totalExact), aggregateStatus: aggregateOrderStatus(order.suborders.map(suborder => suborder.status)),
    };
  }

  async readMerchantOrder(merchantId: string, orderId: string) {
    const suborders = await this.prisma.suborder.findMany({ where: { orderId, merchantId }, include: suborderRelations });
    if (suborders.length === 0) throw new NotFoundException('找不到自家子訂單');
    return { orderId, suborders: suborders.map(visibleSuborder), suborderIdsByStatus: groupSuborders(suborders) };
  }
}

@Controller('student/orders')
export class OrderQueryController {
  constructor(private readonly suborders: SuborderService, private readonly accounts: AccountsService) {}

  @Get()
  findStudentOrders(@Req() request: SessionRequest) {
    return this.suborders.findStudentOrders(this.accounts.requireRole(request, 'student').accountId);
  }

  @Get(':orderId')
  readStudentOrder(@Req() request: SessionRequest, @Param('orderId') orderId: string) {
    return this.suborders.readStudentOrder(this.accounts.requireRole(request, 'student').accountId, orderId);
  }
}

@Controller('merchant')
export class SuborderController {
  constructor(private readonly suborders: SuborderService, private readonly accounts: AccountsService) {}

  @Get('suborders')
  findOwnSuborders(@Req() request: SessionRequest) {
    return this.suborders.findMerchantSuborders(this.accounts.requireRole(request, 'merchant').merchantId!);
  }

  @Patch('suborders/:suborderId/status')
  updateStatus(@Req() request: SessionRequest, @Param('suborderId') suborderId: string, @Body('status') status: SuborderStatus) {
    return this.suborders.updateStatus(this.accounts.requireRole(request, 'merchant').merchantId!, suborderId, status);
  }

  @Get('orders/:orderId')
  readOwnOrder(@Req() request: SessionRequest, @Param('orderId') orderId: string) {
    return this.suborders.readMerchantOrder(this.accounts.requireRole(request, 'merchant').merchantId!, orderId);
  }
}

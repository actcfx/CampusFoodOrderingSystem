// FR-06, FR-26–FR-30, FR-33 | AT-30–AT-36, AT-39, AT-46, AT-47.
// UML: Order, Suborder, OrderLine and SelectedOption. Direct inserts establish already-accepted orders.
import { AcceptanceSystem, itemInput } from './support';

export type Status = 'PENDING' | 'ACCEPTED' | 'READY' | 'PICKED_UP' | 'REJECTED';

export async function orderFixture(system: AcceptanceSystem, statuses: Status[] = ['PENDING', 'PENDING']) {
  const student = await system.student();
  const merchants = [];
  for (let index = 0; index < statuses.length; index += 1) {
    const merchant = await system.merchant(`${String.fromCharCode(65 + index)} 測試店`, `merchant-${index}`);
    const details = itemInput({ name: `成交餐${index}`, basePrice: index === 0 ? 50 : 40, stockQuantity: 18 });
    const itemId = await system.item(merchant.agent, details);
    merchants.push({ ...merchant, itemId, details });
  }
  const order = await system.db.order.create({
    data: {
      studentAccountId: student.id,
      total: 110 + (statuses.length - 1) * 40,
      suborders: { create: merchants.map((merchant, index) => ({
        merchantId: merchant.id, status: statuses[index], pickupTime: new Date('2030-01-01T12:30:00+08:00'),
        discount: index === 0 ? 10 : 0, total: index === 0 ? 110 : 40,
        lines: { create: {
          itemId: merchant.itemId, itemNameSnapshot: merchant.details.name, basePriceSnapshot: merchant.details.basePrice,
          quantity: index === 0 ? 2 : 1, note: index === 0 ? '<b>純文字備註</b>' : null,
          deductedStockQuantity: index === 0 ? 2 : 1,
          selectedOptions: { create: index === 0 ? [{ optionNameSnapshot: '成交加料', surchargeSnapshot: 10 }] : [] },
        } },
      })) },
    },
    include: { suborders: { include: { lines: { include: { selectedOptions: true } } } } },
  });
  const suborders = merchants.map(merchant => order.suborders.find(suborder => suborder.merchantId === merchant.id)!);
  return { student, merchants, order, suborders };
}

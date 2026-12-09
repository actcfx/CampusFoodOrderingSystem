// FR-11–FR-15, FR-18–FR-21 | AT-16–AT-20, AT-22–AT-24, AT-40, AT-41, AT-43, AT-49
// UML: Cart, CartLine and browser tab session storage in sequence-order.
import type { MenuItem } from './catalog-page';
import { addAmounts, compareAmounts, discountedAmount, multiplyAmount } from './amounts';
import type { Amount } from './amounts';

export interface CartLine {
  cartLineId: string;
  item: MenuItem;
  selectedOptionIds: string[];
  quantity: number;
  note: string;
}
export interface StoredCart { lines: CartLine[]; modifiedAt: number }
const storageKey = 'campus-cart';
export const cartLifetime = 10 * 60 * 1000;

export function readCart(): StoredCart {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (stored && Array.isArray(stored.lines) && typeof stored.modifiedAt === 'number') return stored;
  } catch { /* An invalid browser value starts an empty cart. */ }
  return { lines: [], modifiedAt: Date.now() };
}

export function writeCart(cart: StoredCart) {
  const lines = cart.lines.map(line => ({ ...line, item: { ...line.item, image: null } }));
  sessionStorage.setItem(storageKey, JSON.stringify({ ...cart, lines }));
}

export function validateInput(quantity: number, note: string, selected: string[]) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new Error('數量須為 1 至 99 的整數');
  if (Array.from(note).length > 200) throw new Error('備註限 200 字純文字');
  if (new Set(selected).size !== selected.length) throw new Error('每個選項至多選一次');
}

export function validateOptions(item: MenuItem, selected: string[]) {
  const options = item.optionGroups.flatMap(group => group.options);
  if (selected.some(id => !options.some(option => option.optionId === id))) throw new Error('選項無效');
  for (const group of item.optionGroups) {
    const count = group.options.filter(option => selected.includes(option.optionId!)).length;
    if (count < group.minimumSelections || count > group.maximumSelections) {
      throw new Error(`每組須選 ${group.minimumSelections} 至 ${group.maximumSelections} 項`);
    }
  }
}

export function validateLine(item: MenuItem, quantity: number, note: string, selected: string[]) {
  validateInput(quantity, note, selected);
  validateOptions(item, selected);
  if (!item.listed || !item.sellable) throw new Error('品項目前不可選購');
  if (item.inventoryMode === 'QUANTITY' && quantity > (item.stockQuantity ?? 0)) throw new Error('數量超過可用庫存');
}

export function saveLine(lines: CartLine[], line: CartLine, editingId?: string): CartLine[] {
  validateLine(line.item, line.quantity, line.note, line.selectedOptionIds);
  if (editingId) {
    if (!lines.some(current => current.cartLineId === editingId)) throw new Error('此購物車明細已失效');
    return lines.map(current => current.cartLineId === editingId ? line : current);
  }
  const index = lines.findIndex(current => current.item.itemId === line.item.itemId && current.note === line.note
    && current.selectedOptionIds.length === line.selectedOptionIds.length
    && current.selectedOptionIds.every(id => line.selectedOptionIds.includes(id)));
  if (index === -1) return [...lines, line];
  const merged = { ...line, cartLineId: lines[index].cartLineId, quantity: lines[index].quantity + line.quantity };
  validateLine(merged.item, merged.quantity, merged.note, merged.selectedOptionIds);
  return lines.map((current, currentIndex) => currentIndex === index ? merged : current);
}

export function lineAmounts(line: CartLine) {
  const surcharge = line.item.optionGroups.flatMap(group => group.options)
    .filter(option => line.selectedOptionIds.includes(option.optionId!)).reduce<Amount>((sum, option) => addAmounts(sum, option.surcharge), '0');
  return { baseUnitPrice: line.item.basePrice, addOnAmount: multiplyAmount(surcharge, line.quantity), subtotal: multiplyAmount(addAmounts(line.item.basePrice, surcharge), line.quantity) };
}

export function merchantAmounts(lines: CartLine[]) {
  const merchants = [...new Set(lines.map(line => line.item.merchantId))];
  return merchants.map(merchantId => {
    const ownLines = lines.filter(line => line.item.merchantId === merchantId);
    const subtotal = ownLines.reduce<Amount>((sum, line) => addAmounts(sum, lineAmounts(line).subtotal), '0');
    const discount = ownLines[0].item.fixedDiscount;
    const effectiveDiscount = discount !== undefined && discount !== null && compareAmounts(discount, subtotal) <= 0 ? discount : '0';
    return { merchantId, name: ownLines[0].item.merchantName ?? '商家', lines: ownLines, subtotal, effectiveDiscount, total: discountedAmount(subtotal, effectiveDiscount) };
  });
}

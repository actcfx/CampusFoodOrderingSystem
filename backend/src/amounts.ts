// FR-07, FR-11, FR-18–FR-21, FR-23, FR-24, FR-28 | AT-12, AT-16, AT-22–AT-24, AT-27, AT-33, AT-43, AT-48, AT-50
// UML: Item, CustomOption, Merchant, Order, Suborder and order snapshots.
import { BadRequestException } from '@nestjs/common';

export type Amount = number | string;

export function exactAmount(value: unknown, label = '金額'): bigint {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return BigInt(value);
  if (typeof value === 'string' && /^\d+$/.test(value)) return BigInt(value);
  throw new BadRequestException(`${label}須為非負整數`);
}

export function amountValue(value: bigint): Amount {
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value.toString();
}

export function readAmount(legacy: number, exact: string | null | undefined): Amount {
  return exact === null || exact === undefined ? legacy : amountValue(BigInt(exact));
}

export function storeAmount(value: Amount) {
  const exact = exactAmount(value);
  // Nullable text extends the original Int columns without rewriting existing rows.
  return exact <= 2147483647n
    ? { legacy: Number(exact), exact: null }
    : { legacy: 0, exact: exact.toString() };
}

export function addAmounts(...values: Amount[]): Amount {
  return amountValue(values.reduce((sum, value) => sum + exactAmount(value), 0n));
}

export function multiplyAmount(value: Amount, quantity: number): Amount {
  return amountValue(exactAmount(value) * BigInt(quantity));
}

export function compareAmounts(left: Amount, right: Amount): number {
  const difference = exactAmount(left) - exactAmount(right);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

export function discountedAmount(subtotal: Amount, discount: Amount): Amount {
  return amountValue(exactAmount(subtotal) - exactAmount(discount));
}

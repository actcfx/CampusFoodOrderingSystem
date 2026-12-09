// FR-07, FR-11, FR-18–FR-21, FR-23, FR-24, FR-28 | AT-12, AT-16, AT-22–AT-24, AT-27, AT-33, AT-43, AT-48, AT-50
// UML: Item, CustomOption, Merchant, Order, Suborder and order snapshots.
import { BadRequestException, CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map } from 'rxjs';

export type Amount = bigint;

export function exactAmount(value: unknown, label = '金額'): Amount {
  if (typeof value === 'bigint' && value >= 0n) return value;
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return BigInt(value);
  if (typeof value === 'string' && /^\d+$/.test(value)) return BigInt(value);
  throw new BadRequestException(`${label}須為非負整數`);
}

export function sameAmount(value: unknown, expected: Amount): boolean {
  try { return exactAmount(value) === expected; }
  catch { return false; }
}

export function amountJson(_key: string, value: unknown): unknown {
  return typeof value === 'bigint' ? value.toString() : value;
}

@Injectable()
export class AmountSerializationInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(map(value => value === undefined ? undefined : JSON.parse(JSON.stringify(value, amountJson))));
  }
}

export function addAmounts(...values: Amount[]): Amount {
  return values.reduce((sum, value) => sum + value, 0n);
}

export function multiplyAmount(value: Amount, quantity: number): Amount {
  return value * BigInt(quantity);
}

export function compareAmounts(left: Amount, right: Amount): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function discountedAmount(subtotal: Amount, discount: Amount): Amount {
  return subtotal - discount;
}

// FR-07, FR-11, FR-18–FR-21, FR-23 | AT-12, AT-16, AT-22–AT-24, AT-27, AT-43, AT-48, AT-50
// UML: Item, CustomOption, Merchant, CartLine and student amount confirmation.
export type Amount = number | string;

export function amountValue(value: bigint): Amount {
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value.toString();
}

export function amountInput(value: string): Amount {
  if (/^\d+$/.test(value)) return amountValue(BigInt(value));
  const numeric = value.trim() === '' ? NaN : Number(value);
  return Number.isSafeInteger(numeric) && numeric >= 0 ? numeric : value;
}

export function addAmounts(...values: Amount[]): Amount {
  return amountValue(values.reduce((sum, value) => sum + BigInt(value), 0n));
}

export function multiplyAmount(value: Amount, quantity: number): Amount {
  return amountValue(BigInt(value) * BigInt(quantity));
}

export function compareAmounts(left: Amount, right: Amount): number {
  const difference = BigInt(left) - BigInt(right);
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

export function discountedAmount(subtotal: Amount, discount: Amount): Amount {
  return amountValue(BigInt(subtotal) - BigInt(discount));
}

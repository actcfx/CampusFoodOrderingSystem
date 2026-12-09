// FR-16, FR-17, FR-21–FR-25, FR-31 | AT-21, AT-23–AT-29, AT-32, AT-37, AT-44, AT-45, AT-48
// UML: Student UI, Order Service confirmation and Cart in sequence-order and activity-order.
import { useRef, useState } from 'react';
import { api } from './api';
import { lineAmounts, merchantAmounts } from './cart';
import type { CartLine } from './cart';
import { addAmounts } from './amounts';
import type { Amount } from './amounts';

interface Amounts {
  merchantAmounts: {
    merchantId: string; fixedDiscount: Amount | null; subtotal: Amount; effectiveDiscount: Amount; total: Amount;
    lines: { cartLineId: string; baseUnitPrice: Amount; addOnAmount: Amount; subtotal: Amount; selectedOptions: { optionId: string; surcharge: Amount }[] }[];
  }[];
  orderTotal: Amount;
}
interface Submission {
  outcome: 'submitted' | 'failed' | 'requires_confirmation';
  orderId?: string;
  reason?: string;
  amounts?: Amounts;
}

function confirmedAmounts(lines: CartLine[]): Amounts {
  const merchants = merchantAmounts(lines).map(merchant => ({
    merchantId: merchant.merchantId, fixedDiscount: merchant.lines[0].item.fixedDiscount ?? null,
    subtotal: merchant.subtotal, effectiveDiscount: merchant.effectiveDiscount, total: merchant.total,
    lines: merchant.lines.map(line => ({ cartLineId: line.cartLineId, ...lineAmounts(line),
      selectedOptions: line.item.optionGroups.flatMap(group => group.options)
        .filter(option => line.selectedOptionIds.includes(option.optionId!))
        .map(option => ({ optionId: option.optionId!, surcharge: option.surcharge })),
    })),
  }));
  return { merchantAmounts: merchants, orderTotal: merchants.reduce<Amount>((sum, merchant) => addAmounts(sum, merchant.total), '0') };
}

export function CheckoutControls({ lines, editing, onUpdate, onSubmittingChange }: {
  lines: CartLine[]; editing: boolean; onUpdate: (lines: CartLine[]) => void; onSubmittingChange: (busy: boolean) => void;
}) {
  const [pickupTimes, setPickupTimes] = useState<Record<string, string>>({});
  const [confirmationContent, setConfirmationContent] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const merchants = merchantAmounts(lines);
  const requiresConfirmation = confirmationContent === JSON.stringify({ lines, pickupTimes });

  async function submit() {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); onSubmittingChange(true); setError('');
    try {
      const content = {
        lines: lines.map(line => ({ cartLineId: line.cartLineId, itemId: line.item.itemId, quantity: line.quantity,
          selectedOptionIds: line.selectedOptionIds, note: line.note })),
        pickupTimes: merchants.map(merchant => ({ merchantId: merchant.merchantId, pickupTime: pickupTimes[merchant.merchantId] ?? '' })),
        confirmedAmounts: confirmedAmounts(lines),
      };
      const fingerprint = JSON.stringify(content);
      let pending: { fingerprint: string; confirmationId: string } | null = null;
      try { pending = JSON.parse(sessionStorage.getItem('campus-order-confirmation') ?? 'null'); } catch { /* Start a new confirmation for invalid storage. */ }
      const confirmationId = pending?.fingerprint === fingerprint ? pending.confirmationId : crypto.randomUUID();
      sessionStorage.setItem('campus-order-confirmation', JSON.stringify({ fingerprint, confirmationId }));
      const response = await api<Submission>('/student/orders', 'POST', { ...content, confirmationId });
      if (response.outcome === 'failed') { setError(response.reason ?? '送單失敗'); return; }
      if (response.outcome === 'requires_confirmation') {
        const amounts = response.amounts!;
        const updatedLines = lines.map(line => {
          const merchant = amounts.merchantAmounts.find(value => value.merchantId === line.item.merchantId)!;
          const updated = merchant.lines.find(value => value.cartLineId === line.cartLineId)!;
          return { ...line, item: { ...line.item, basePrice: updated.baseUnitPrice, fixedDiscount: merchant.fixedDiscount,
            optionGroups: line.item.optionGroups.map(group => ({ ...group, options: group.options.map(option => {
              const price = updated.selectedOptions.find(value => value.optionId === option.optionId);
              return price ? { ...option, surcharge: price.surcharge } : option;
            }) })),
          } };
        });
        onUpdate(updatedLines);
        setConfirmationContent(JSON.stringify({ lines: updatedLines, pickupTimes }));
        return;
      }
      onUpdate([]);
      sessionStorage.removeItem('campus-order-confirmation');
      window.location.assign(`/student/orders/${encodeURIComponent(response.orderId!)}?result=1`);
    } catch (error) { setError((error as Error).message); }
    finally { submitting.current = false; setBusy(false); onSubmittingChange(false); }
  }
  if (lines.length === 0) return null;
  return <div>{merchants.map(merchant => <label key={merchant.merchantId}>{merchant.name} 取餐時間（台北）
    <input type="datetime-local" value={pickupTimes[merchant.merchantId] ?? ''} disabled={busy} onChange={event => setPickupTimes({ ...pickupTimes, [merchant.merchantId]: event.target.value })} />
  </label>)}
    {error && <p role="alert">{error}</p>}
    {requiresConfirmation ? <><p role="status">金額已變動，請確認更新後明細與總額。</p><button disabled={busy || editing} onClick={submit}>確認新金額</button>
      <button disabled={busy} onClick={() => setConfirmationContent(null)}>取消送單</button></>
      : <button disabled={busy || editing} onClick={submit}>確認送單</button>}
  </div>;
}

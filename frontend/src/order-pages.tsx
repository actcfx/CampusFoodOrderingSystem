// FR-13, FR-17–FR-19, FR-21, FR-26, FR-28–FR-31, FR-33 | AT-18, AT-23, AT-30, AT-33–AT-37, AT-46–AT-48
// UML: Order, Suborder, OrderLine, SelectedOption; student/merchant queries in sequence-suborders.
import { useEffect, useState } from 'react';
import { api } from './api';
import type { Amount } from './amounts';

type Status = 'PENDING' | 'ACCEPTED' | 'READY' | 'PICKED_UP' | 'REJECTED';
const statusLabels: Record<Status, string> = { PENDING: '待接單', ACCEPTED: '已接單', READY: '可取餐', PICKED_UP: '已取餐', REJECTED: '已拒單' };
const aggregateLabels: Record<string, string> = { SUBMITTED: '送出', IN_PREPARATION: '製作中', COMPLETE: '完成', PICKED_UP: '已取餐', REJECTED: '已拒單' };
const nextStates: Record<Status, Status[]> = { PENDING: ['ACCEPTED', 'REJECTED'], ACCEPTED: ['READY'], READY: ['PICKED_UP'], PICKED_UP: [], REJECTED: [] };
interface Suborder {
  suborderId: string;
  merchant: { merchantId: string; name: string };
  status: Status;
  pickupTime: string;
  discount: Amount;
  total: Amount;
  lines: {
    itemNameSnapshot: string; basePriceSnapshot: Amount; quantity: number; note: string | null;
    selectedOptions: { optionNameSnapshot: string; surchargeSnapshot: Amount }[];
    addOnAmount: Amount; subtotal: Amount;
  }[];
}
interface OrderDetails {
  orderId: string;
  suborders: Suborder[];
  suborderIdsByStatus: Partial<Record<Status, string[]>>;
  total?: Amount;
  aggregateStatus?: string;
}

export function OrderList({ merchant = false }: { merchant?: boolean }) {
  const [orders, setOrders] = useState<{ orderId: string; suborder?: Suborder }[]>([]);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  async function load() {
    setError('');
    try { setOrders(await api(merchant ? '/merchant/suborders' : '/student/orders')); setLoaded(true); }
    catch (error) { setError((error as Error).message); }
  }
  useEffect(() => { void load(); }, [merchant]);
  return <main><h1>{merchant ? '子訂單管理' : '我的訂單'}</h1><a href={merchant ? '/merchant' : '/'}>返回</a><button onClick={load}>重新整理</button>
    {error && <p role="alert">{error}</p>}{loaded && orders.length === 0 && <p>目前沒有訂單</p>}
    {merchant ? Object.entries(statusLabels).map(([status, label]) => {
      const group = orders.filter(order => order.suborder?.status === status);
      return group.length > 0 && <section key={status}><h2>{label}</h2>{group.map(order => <article key={order.suborder!.suborderId}>
        <p>整筆訂單識別碼 {order.orderId}</p><a href={`/merchant/orders/${order.orderId}`}>{order.suborder!.suborderId}</a>
      </article>)}</section>;
    }) : <ul>{orders.map(order => <li key={order.orderId}><a href={`/student/orders/${order.orderId}`}>{order.orderId}</a></li>)}</ul>}
  </main>;
}

export function OrderPage({ orderId, merchant = false, result = false }: { orderId: string; merchant?: boolean; result?: boolean }) {
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    setError('');
    try { setOrder(await api(`/${merchant ? 'merchant' : 'student'}/orders/${encodeURIComponent(orderId)}`)); }
    catch (error) { setOrder(null); setError((error as Error).message); }
  }
  useEffect(() => { void load(); }, [orderId, merchant]);
  async function update(suborderId: string, status: Status) {
    setBusy(true); setError('');
    try { await api(`/merchant/suborders/${suborderId}/status`, 'PATCH', { status }); await load(); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
    return <main><h1>{result && order ? '送單成功' : '訂單明細'}</h1>
    {result ? <a href={`/student/orders/${encodeURIComponent(orderId)}`}>查看訂單</a> : <a href={merchant ? '/merchant/orders' : '/student/orders'}>訂單清單</a>}
    <button onClick={load} disabled={busy}>重新整理</button><a href="/">點餐前台</a>
    {error && <p role="alert">{error}</p>}
    {order && <><p>整筆訂單識別碼</p><p>{order.orderId}</p>
      {order.aggregateStatus && <p>彙總狀態 {aggregateLabels[order.aggregateStatus]}</p>}
      {Object.entries(order.suborderIdsByStatus).map(([status, ids]) => <section key={status}><h2>{statusLabels[status as Status]}</h2>
        {ids!.map(id => <p key={id}><a href={`#suborder-${id}`}>{id}</a></p>)}
      </section>)}
      {order.suborders.map(suborder => <article key={suborder.suborderId} id={`suborder-${suborder.suborderId}`}>
        <h2>{suborder.merchant.name}</h2><p>子訂單識別碼 {suborder.suborderId}</p><p>目前狀態 {statusLabels[suborder.status]}</p>
        <p>取餐時間 {new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Taipei' }).format(new Date(suborder.pickupTime))}（台北）</p>
        {suborder.lines.map((line, index) => <div key={index}><h3>{line.itemNameSnapshot}</h3><p>數量 {line.quantity}</p>
          <ul>{line.selectedOptions.map((option, optionIndex) => <li key={optionIndex}>{option.optionNameSnapshot} +NT${option.surchargeSnapshot}</li>)}</ul>
          {line.note && <p>{line.note}</p>}<p>單價 NT${line.basePriceSnapshot} · 加購金額 NT${line.addOnAmount} · 小計 NT${line.subtotal}</p>
        </div>)}
        <p>實際折扣 NT${suborder.discount} · 子訂單總額 NT${suborder.total}</p>
        {merchant && nextStates[suborder.status].map(status => <button key={status} disabled={busy} onClick={() => update(suborder.suborderId, status)}>{statusLabels[status]}</button>)}
      </article>)}
      {order.total !== undefined && <p>整筆訂單總額 NT${order.total}</p>}
    </>}
  </main>;
}

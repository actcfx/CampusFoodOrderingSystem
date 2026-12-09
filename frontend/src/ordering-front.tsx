// FR-03–FR-05, FR-11–FR-25, FR-29 | AT-06–AT-09, AT-16–AT-29, AT-34, AT-40–AT-45, AT-48, AT-49
// UML: Student UI, Merchant Catalog, Cart and CartLine in sequence-order.
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { api } from './api';
import type { Session } from './api';
import { ItemImage } from './catalog-page';
import type { MenuItem } from './catalog-page';
import { cartLifetime, lineAmounts, merchantAmounts, readCart, saveLine, validateInput, validateOptions, writeCart } from './cart';
import type { CartLine, StoredCart } from './cart';
import { CheckoutControls } from './checkout-controls';
import { addAmounts } from './amounts';
import type { Amount } from './amounts';

interface Merchant { merchantId: string; name: string }
interface SearchResult { merchants: Merchant[]; items: MenuItem[] }
interface Selection {
  item: MenuItem;
  existing?: CartLine;
  error?: string;
  beforeDirectAddition?: StoredCart;
}

function LineEditor({ item, existing, initialError, directlyAdded, disabled, onAdjust, onSave, onCancel }: {
  item: MenuItem; existing?: CartLine; initialError?: string; directlyAdded: boolean; disabled: boolean; onAdjust: () => void;
  onSave: (line: CartLine) => Promise<void>; onCancel: () => void;
}) {
  const [selected, setSelected] = useState(existing?.selectedOptionIds ?? []);
  const initialItem = useRef(item);
  const [quantity, setQuantity] = useState(String(existing?.quantity ?? 1));
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState(initialError ?? '');
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (directlyAdded) { onCancel(); return; }
    setError('');
    try {
      const count = quantity.trim() === '' ? NaN : Number(quantity);
      validateInput(count, note, selected);
      validateOptions(item, selected);
      setBusy(true);
      await onSave({ cartLineId: existing?.cartLineId ?? crypto.randomUUID(), item, selectedOptionIds: selected, quantity: count, note });
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  return <section><h2>{item.name} 客製化選項</h2><form onSubmit={save} noValidate>
    {directlyAdded && <p role="status">已加入 1 份，可調整此次加入的數量與備註。</p>}
    <label>數量<input type="number" step="any" disabled={busy || disabled} value={quantity} onChange={event => { onAdjust(); setQuantity(event.target.value); }} /></label>
    <label htmlFor="cart-line-note">備註</label><textarea id="cart-line-note" disabled={busy || disabled} value={note} onChange={event => { onAdjust(); setNote(event.target.value); }} />
    {item.optionGroups.map((group, index) => <fieldset key={group.optionGroupId}>
      <legend>選項群組 {index + 1}，可選 {group.minimumSelections} 至 {group.maximumSelections} 項</legend>
      {group.options.map(option => <label className="choice" key={option.optionId}><input type="checkbox" disabled={busy || disabled} checked={selected.includes(option.optionId!)} onChange={event => setSelected(event.target.checked ? [...selected, option.optionId!] : selected.filter(id => id !== option.optionId))} />{option.name} +NT${option.surcharge}</label>)}
    </fieldset>)}
    {initialItem.current.optionGroups.flatMap(group => group.options)
      .filter(option => selected.includes(option.optionId!) && !item.optionGroups.some(group => group.options.some(current => current.optionId === option.optionId)))
      .map(option => <label className="choice" key={option.optionId}><input type="checkbox" disabled={busy || disabled} checked onChange={() => setSelected(selected.filter(id => id !== option.optionId))} />{option.name}（選項已失效，請移除）</label>)}
    {error && <p role="alert">{error}</p>}
    <button disabled={busy || disabled}>保存選擇</button><button type="button" disabled={busy || disabled} onClick={onCancel}>{directlyAdded ? '完成' : '取消'}</button>
  </form></section>;
}

function CartView({ lines, editing, onEdit, onRemove, checkout }: { lines: CartLine[]; editing: boolean; onEdit: (line: CartLine) => void; onRemove: (id: string) => void; checkout: ReactNode }) {
  const amounts = merchantAmounts(lines);
  return <section><h2>購物車</h2>{lines.length === 0 && <p>尚未選購餐點</p>}
    {amounts.map(merchant => <div key={merchant.merchantId}><h3>{merchant.name}</h3>
      {merchant.lines.map(line => {
        const amount = lineAmounts(line);
        return <article key={line.cartLineId}><h3>{line.item.name}</h3><p>數量 {line.quantity}</p>
          <ul>{line.item.optionGroups.flatMap(group => group.options).filter(option => line.selectedOptionIds.includes(option.optionId!)).map(option => <li key={option.optionId}>{option.name}</li>)}</ul>
          <p>{line.note}</p><p>單價 NT${amount.baseUnitPrice} · 加購金額 NT${amount.addOnAmount} · 小計 NT${amount.subtotal}</p>
          <button disabled={editing} onClick={() => onEdit(line)}>修改明細</button><button disabled={editing} onClick={() => onRemove(line.cartLineId)}>移除</button>
        </article>;
      })}<p>折扣前金額 NT${merchant.subtotal} · 實際折扣 NT${merchant.effectiveDiscount} · 子訂單總額 NT${merchant.total}</p>
    </div>)}<p>整筆訂單總額 NT${amounts.reduce<Amount>((sum, merchant) => addAmounts(sum, merchant.total), '0')}</p>{checkout}
  </section>;
}

export function OrderingFront() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [nameSort, setNameSort] = useState('asc');
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [allItems, setAllItems] = useState<MenuItem[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const catalogRequest = useRef(0);
  const [keyword, setKeyword] = useState('');
  const [priceSort, setPriceSort] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [minimumPrice, setMinimumPrice] = useState('');
  const [maximumPrice, setMaximumPrice] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [loadingSelection, setLoadingSelection] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stored, setStored] = useState<StoredCart>(() => readCart());
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [error, setError] = useState('');

  useEffect(() => () => { catalogRequest.current++; }, []);

  useEffect(() => {
    api<Merchant[]>(`/catalog/merchants${nameSort === 'asc' ? '' : '?nameSort=desc'}`).then(setMerchants).catch((error: Error) => setError(error.message));
  }, [nameSort]);
  useEffect(() => {
    api<Session | null>('/accounts/session').then(session => setSignedIn(session?.role === 'student')).catch((error: Error) => setError(error.message));
  }, []);
  useEffect(() => {
    if (signedIn !== false || stored.lines.length === 0) return;
    function expire() {
      const empty = { lines: [], modifiedAt: Date.now() };
      writeCart(empty); setStored(empty);
    }
    const remaining = stored.modifiedAt + cartLifetime - Date.now();
    if (remaining < 0) { expire(); return; }
    const timeout = window.setTimeout(expire, remaining + 1);
    return () => window.clearTimeout(timeout);
  }, [signedIn, stored]);

  function updateCart(lines: CartLine[]) {
    const next = { lines, modifiedAt: Date.now() };
    writeCart(next); setStored(next);
  }
  function beginAdjustment() {
    if (!selection?.beforeDirectAddition) return;
    // The default one-item addition becomes a draft when its quantity or note is adjusted.
    const before = selection.beforeDirectAddition;
    writeCart(before); setStored(before);
    setSelection({ ...selection, beforeDirectAddition: undefined });
  }
  async function selectItem(shownItem: MenuItem) {
    const item = { ...shownItem, merchantName: shownItem.merchantName ?? merchant?.name };
    setSelection(null); setError('');
    if (item.optionGroups.length > 0) { setSelection({ item }); return; }
    setLoadingSelection(true);
    try {
      const menu = await api<MenuItem[]>(`/catalog/merchants/${item.merchantId}/menu`);
      const current = menu.find(value => value.itemId === item.itemId);
      if (!current) throw new Error('品項目前不可選購');
      const latestItem = { ...current, image: null, merchantName: current.merchantName ?? item.merchantName };
      if (latestItem.optionGroups.length > 0) { setSelection({ item: latestItem }); return; }
      const latest = readCart();
      const before = signedIn === false && Date.now() - latest.modifiedAt > cartLifetime
        ? { lines: [], modifiedAt: Date.now() } : latest;
      const line = { cartLineId: crypto.randomUUID(), item: latestItem, selectedOptionIds: [], quantity: 1, note: '' };
      try {
        updateCart(saveLine(before.lines, line).map(value => value.item.merchantId === latestItem.merchantId
          ? { ...value, item: { ...value.item, fixedDiscount: latestItem.fixedDiscount } } : value));
        setSelection({ item: latestItem, beforeDirectAddition: before });
      } catch (error) { setSelection({ item: latestItem, error: (error as Error).message }); }
    } catch (error) { setError((error as Error).message); }
    finally { setLoadingSelection(false); }
  }
  async function showMenu(next: Merchant) {
    const request = ++catalogRequest.current;
    setError(''); setMerchant(next); setKeyword(''); setCategoryId(''); setPriceSort(''); setResult(null);
    setAllItems([]); setItems([]); setLoadingMenu(true);
    try {
      const menu = await api<MenuItem[]>(`/catalog/merchants/${next.merchantId}/menu`);
      if (request !== catalogRequest.current) return;
      setAllItems(menu); setItems(menu);
    } catch (error) {
      if (request === catalogRequest.current) setError((error as Error).message);
    } finally { if (request === catalogRequest.current) setLoadingMenu(false); }
  }
  async function search(event: FormEvent) {
    event.preventDefault();
    if (loadingMenu) return;
    const request = ++catalogRequest.current;
    setError('');
    const query = new URLSearchParams();
    if (keyword) query.set('keyword', keyword);
    if (priceSort) query.set('priceSort', priceSort);
    try {
      if (merchant) {
        if (categoryId) query.set('categoryId', categoryId);
        const menu = await api<MenuItem[]>(`/catalog/merchants/${merchant.merchantId}/menu?${query}`);
        if (request === catalogRequest.current) setItems(menu);
      } else {
        if (minimumPrice) query.set('minimumPrice', minimumPrice);
        if (maximumPrice) query.set('maximumPrice', maximumPrice);
        const found = await api<SearchResult>(`/catalog/search?${query}`);
        if (request === catalogRequest.current) setResult(found);
      }
    } catch (error) { if (request === catalogRequest.current) setError((error as Error).message); }
  }
  async function saveSelection(line: CartLine) {
    const menu = await api<MenuItem[]>(`/catalog/merchants/${line.item.merchantId}/menu`);
    const current = menu.find(item => item.itemId === line.item.itemId);
    if (!current) throw new Error('品項目前不可選購');
    const item = { ...current, image: null, merchantName: current.merchantName ?? line.item.merchantName };
    setSelection(previous => previous ? { ...previous, item } : null);
    const latest = readCart();
    const expired = signedIn === false && Date.now() - latest.modifiedAt > cartLifetime;
    const lines = saveLine(expired ? [] : latest.lines, { ...line, item }, selection?.existing?.cartLineId);
    updateCart(lines.map(value => value.item.merchantId === item.merchantId
      ? { ...value, item: { ...value.item, fixedDiscount: item.fixedDiscount } } : value));
    setSelection(null);
  }
  async function editSelection(line: CartLine) {
    setError(''); setLoadingSelection(true);
    try {
      const menu = await api<MenuItem[]>(`/catalog/merchants/${line.item.merchantId}/menu`);
      const item = menu.find(value => value.itemId === line.item.itemId);
      if (!item) throw new Error('品項目前不可選購，可移除此明細');
      const validIds = new Set(item.optionGroups.flatMap(group => group.options.map(option => option.optionId)));
      setSelection({ item: { ...item, image: null, merchantName: item.merchantName ?? line.item.merchantName },
        existing: { ...line, selectedOptionIds: line.selectedOptionIds.filter(id => validIds.has(id)) } });
    } catch (error) { setError((error as Error).message); }
    finally { setLoadingSelection(false); }
  }
  const categories = [...new Map(allItems.filter(item => item.categoryId).map(item => [item.categoryId!, item.category!])).entries()];
  const shown = merchant ? items : result?.items ?? [];
  const editing = selection !== null && !selection.beforeDirectAddition || loadingSelection || submitting;
  return <main><header><h1>校園點餐系統</h1><nav aria-label="登入"><a href="/student/sign-in">學生登入</a><a href="/student/orders">我的訂單</a><a href="/merchant/sign-in">商家後台登入</a><a href="/administration/sign-in">後台管理系統登入</a></nav></header>
    {error && <p role="alert">{error}</p>}
    <section><h2>商家</h2><label>商家名稱排序<select value={nameSort} onChange={event => setNameSort(event.target.value)}><option value="asc">名稱升冪</option><option value="desc">名稱降冪</option></select></label>
      {merchants.length === 0 ? <p>暫無餐點</p> : merchants.map(merchant => <button key={merchant.merchantId} onClick={() => showMenu(merchant)}>{merchant.name}</button>)}
    </section>
    <section><h2>{merchant ? merchant.name : '全站搜尋'}</h2>
      {merchant && <button onClick={() => { catalogRequest.current++; setMerchant(null); setKeyword(''); setCategoryId(''); setResult(null); setAllItems([]); setItems([]); setLoadingMenu(false); }}>返回全站</button>}
      <form onSubmit={search}><label>{merchant ? '店內搜尋' : '搜尋關鍵字'}<input value={keyword} onChange={event => setKeyword(event.target.value)} /></label>
        <label>品項價格排序<select value={priceSort} onChange={event => setPriceSort(event.target.value)}><option value="">預設排序</option><option value="asc">價格升冪</option><option value="desc">價格降冪</option></select></label>
        {merchant ? <label>分類<select value={categoryId} onChange={event => setCategoryId(event.target.value)}><option value="">全部分類</option>{categories.map(([id, name]) => <option key={id} value={id}>{name}</option>)}<option value="uncategorized">未分類</option></select></label>
          : <><label>金額下限<input inputMode="numeric" value={minimumPrice} onChange={event => setMinimumPrice(event.target.value)} /></label><label>金額上限<input inputMode="numeric" value={maximumPrice} onChange={event => setMaximumPrice(event.target.value)} /></label></>}
        <button disabled={loadingMenu}>搜尋</button>
      </form>
      {loadingMenu && <p role="status">載入菜單</p>}
      {merchant && !loadingMenu && allItems.length === 0 && <p>該店家已關店</p>}
      {(merchant && allItems.length > 0 && items.length === 0 || result && result.items.length === 0 && result.merchants.length === 0) && <p>查無結果</p>}
      {!merchant && result?.merchants.map(value => <button key={value.merchantId} onClick={() => showMenu(value)}>{value.name}</button>)}
      <div className="item-grid">{shown.map(item => <article key={item.itemId}>
        <ItemImage image={item.image} name={item.name} /><h3>{item.name}</h3><p>NT${item.basePrice} · {item.category ?? '未分類'}</p><p>{item.sellable ? '可售' : '售罄'}</p>
        <button disabled={!item.sellable || editing} onClick={() => selectItem(item)}>加入購物車</button>
      </article>)}</div>
    </section>
    {selection && <LineEditor key={selection.existing?.cartLineId ?? selection.item.itemId} item={selection.item} existing={selection.existing}
      initialError={selection.error} directlyAdded={selection.beforeDirectAddition !== undefined} disabled={submitting || loadingSelection} onAdjust={beginAdjustment}
      onSave={saveSelection} onCancel={() => setSelection(null)} />}
    {loadingSelection && <p role="status">載入目前品項選項</p>}
    <CartView lines={stored.lines} editing={editing} onEdit={editSelection} onRemove={id => { setSelection(null); updateCart(stored.lines.filter(line => line.cartLineId !== id)); }}
      checkout={<CheckoutControls lines={stored.lines} editing={editing} onUpdate={lines => { setSelection(null); updateCart(lines); }} onSubmittingChange={setSubmitting} />} />
  </main>;
}

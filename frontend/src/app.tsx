// FR-01, FR-02, FR-06, FR-08, FR-10, FR-11, FR-32, NFR-01
// AT-01–AT-05, AT-10, AT-13, AT-15, AT-16, AT-32, AT-38
// UML: Student UI, Merchant Back Office, Administration System, UC_Login, UC_Register, CartLine.
import { useEffect, useState } from 'react';
import { Administration, RoleGate, SignIn, StudentRegistration } from './account-pages';
import { ItemImage, MerchantBackOffice } from './catalog-page';
import type { MenuItem } from './catalog-page';
import { api } from './api';
import './styles.css';

interface Merchant { merchantId: string; name: string }
interface SelectedLine { item: MenuItem; optionIds: string[] }

function ItemSelection({ item, initialOptionIds, onSave, onCancel }: {
  item: MenuItem; initialOptionIds: string[]; onSave: (optionIds: string[]) => void; onCancel: () => void;
}) {
  const [selected, setSelected] = useState(initialOptionIds);
  const [error, setError] = useState('');
  function save() {
    for (const group of item.optionGroups) {
      const count = group.options.filter((option) => selected.includes(option.optionId!)).length;
      if (count < group.minimumSelections || count > group.maximumSelections) {
        setError(`每組須選 ${group.minimumSelections} 至 ${group.maximumSelections} 項`); return;
      }
    }
    onSave(selected);
  }
  return <section><h2>{item.name} 客製化選項</h2>{item.optionGroups.map((group, index) => <fieldset key={group.optionGroupId}>
    <legend>選項群組 {index + 1}，可選 {group.minimumSelections} 至 {group.maximumSelections} 項</legend>
    {group.options.map((option) => <label className="choice" key={option.optionId}><input type="checkbox" checked={selected.includes(option.optionId!)} onChange={(event) => setSelected(event.target.checked ? [...selected, option.optionId!] : selected.filter((id) => id !== option.optionId))} />{option.name} +NT${option.surcharge}</label>)}
  </fieldset>)}{error && <p role="alert">{error}</p>}<button onClick={save}>保存選擇</button><button onClick={onCancel}>取消</button></section>;
}

function OrderingFront() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [selection, setSelection] = useState<{ item: MenuItem; lineIndex?: number } | null>(null);
  const [lines, setLines] = useState<SelectedLine[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api<Merchant[]>('/catalog/merchants').then(setMerchants).catch((error: Error) => setError(error.message)); }, []);
  async function showMenu(merchant: Merchant) {
    setError(''); setMerchant(merchant);
    try { setItems(await api<MenuItem[]>(`/catalog/merchants/${merchant.merchantId}/menu`)); }
    catch (error) { setError((error as Error).message); }
  }
  function saveSelection(optionIds: string[]) {
    if (!selection) return;
    const line = { item: selection.item, optionIds };
    setLines(selection.lineIndex === undefined ? [...lines, line] : lines.map((current, index) => index === selection.lineIndex ? line : current));
    setSelection(null);
  }
  return <main><header><h1>校園點餐系統</h1><nav aria-label="登入"><a href="/student/sign-in">學生登入</a><a href="/merchant/sign-in">商家後台登入</a><a href="/administration/sign-in">後台管理系統登入</a></nav></header>
    {error && <p role="alert">{error}</p>}
    <section><h2>商家</h2>{merchants.length === 0 ? <p>暫無餐點</p> : merchants.map((merchant) => <button key={merchant.merchantId} onClick={() => showMenu(merchant)}>{merchant.name}</button>)}</section>
    {merchant && <section><h2>{merchant.name}</h2>{items.length === 0 && <p>該店家已關店</p>}<div className="item-grid">{items.map((item) => <article key={item.itemId}>
      <ItemImage image={item.image} name={item.name} /><h3>{item.name}</h3><p>NT${item.basePrice} · {item.category ?? '未分類'}</p><p>{item.sellable ? '可售' : '售罄'}</p>
      <button disabled={!item.sellable} onClick={() => item.optionGroups.length ? setSelection({ item }) : setLines([...lines, { item, optionIds: [] }])}>加入購物車</button>
    </article>)}</div></section>}
    {selection && <ItemSelection key={`${selection.item.itemId}-${selection.lineIndex ?? 'new'}`} item={selection.item} initialOptionIds={selection.lineIndex === undefined ? [] : lines[selection.lineIndex].optionIds} onSave={saveSelection} onCancel={() => setSelection(null)} />}
    <section><h2>購物車</h2>{lines.length === 0 && <p>尚未選購餐點</p>}{lines.map((line, index) => <article key={index}><h3>{line.item.name}</h3><ul>{line.item.optionGroups.flatMap((group) => group.options).filter((option) => line.optionIds.includes(option.optionId!)).map((option) => <li key={option.optionId}>{option.name}</li>)}</ul><button onClick={() => setSelection({ item: line.item, lineIndex: index })}>修改選項</button></article>)}</section>
  </main>;
}

export function App() {
  switch (window.location.pathname) {
    case '/': return <OrderingFront />;
    case '/student/sign-in': return <SignIn role="student" />;
    case '/student/register': return <StudentRegistration />;
    case '/merchant/sign-in': return <SignIn role="merchant" />;
    case '/administration/sign-in': return <SignIn role="administrator" />;
    case '/merchant': return <RoleGate role="merchant"><MerchantBackOffice /></RoleGate>;
    case '/administration': return <RoleGate role="administrator"><Administration /></RoleGate>;
    default: return <main><a href="/">返回點餐前台</a></main>;
  }
}

// FR-02, FR-06–FR-11, FR-18, FR-20, FR-24, FR-26, FR-29, NFR-01 | AT-10–AT-16, AT-22, AT-24, AT-28, AT-32, AT-38, AT-39, AT-50
// UML: Merchant Back Office, Catalog, Item, Category, OptionGroup and CustomOption.
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from './api';
import { amountInput } from './amounts';
import type { Amount } from './amounts';

export interface CustomOption { optionId?: string; name: string; surcharge: Amount }
export interface OptionGroup {
  optionGroupId?: string;
  minimumSelections: number;
  maximumSelections: number;
  options: CustomOption[];
}
export interface MenuItem {
  itemId: string;
  merchantId: string;
  merchantName?: string;
  fixedDiscount?: Amount | null;
  name: string;
  basePrice: Amount;
  image: string | null;
  categoryId: string | null;
  category: string | null;
  listed: boolean;
  sellable: boolean;
  inventoryMode: 'QUANTITY' | 'MANUAL_SOLD_OUT';
  stockQuantity: number | null;
  manuallySoldOut: boolean | null;
  optionGroups: OptionGroup[];
}
interface Category { categoryId: string; name: string }
interface MerchantCatalog { merchantId: string; name: string; active: boolean; fixedDiscount: Amount | null; items: MenuItem[]; categories: Category[] }

export function ItemImage({ image, name }: { image: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image]);
  return image && !failed
    ? <img className="item-image" src={image} alt={name} onError={() => setFailed(true)} />
    : <div className="image-placeholder" role="img" aria-label="預設佔位圖">餐點圖片</div>;
}

function OptionEditor({ groups, onChange }: { groups: OptionGroup[]; onChange: (groups: OptionGroup[]) => void }) {
  function updateGroup(index: number, patch: Partial<OptionGroup>) {
    onChange(groups.map((group, current) => current === index ? { ...group, ...patch } : group));
  }
  function updateOption(groupIndex: number, optionIndex: number, patch: Partial<CustomOption>) {
    updateGroup(groupIndex, { options: groups[groupIndex].options.map((option, index) => index === optionIndex ? { ...option, ...patch } : option) });
  }
  return <section><h3>客製化選項</h3>{groups.map((group, groupIndex) => <fieldset key={groupIndex}>
    <legend>選項群組 {groupIndex + 1}</legend>
    <label>最少可選數<input type="number" min="0" step="1" required value={group.minimumSelections} onChange={(event) => updateGroup(groupIndex, { minimumSelections: event.target.valueAsNumber })} /></label>
    <label>最多可選數<input type="number" min="0" step="1" required value={group.maximumSelections} onChange={(event) => updateGroup(groupIndex, { maximumSelections: event.target.valueAsNumber })} /></label>
    {group.options.map((option, optionIndex) => <div className="option-edit" key={optionIndex}>
      <label>選項名稱<input required value={option.name} onChange={(event) => updateOption(groupIndex, optionIndex, { name: event.target.value })} /></label>
      <label>加價<input inputMode="numeric" required value={option.surcharge} onChange={(event) => updateOption(groupIndex, optionIndex, { surcharge: amountInput(event.target.value) })} /></label>
      <button type="button" onClick={() => updateGroup(groupIndex, { options: group.options.filter((_, index) => index !== optionIndex) })}>移除選項</button>
    </div>)}
    <button type="button" onClick={() => updateGroup(groupIndex, { options: [...group.options, { name: '', surcharge: '0' }] })}>新增選項</button>
    <button type="button" onClick={() => onChange(groups.filter((_, index) => index !== groupIndex))}>移除群組</button>
  </fieldset>)}<button type="button" onClick={() => onChange([...groups, { minimumSelections: 0, maximumSelections: 1, options: [{ name: '', surcharge: '0' }] }])}>新增選項群組</button></section>;
}

function ItemEditor({ item, categories, onSaved, onCancel }: { item: MenuItem | null; categories: Category[]; onSaved: () => Promise<void>; onCancel: () => void }) {
  const [mode, setMode] = useState(item?.inventoryMode ?? '');
  const [stock, setStock] = useState(item?.stockQuantity?.toString() ?? '');
  const [manual, setManual] = useState(item?.manuallySoldOut === null || item?.manuallySoldOut === undefined ? '' : item.manuallySoldOut ? 'sold-out' : 'sellable');
  const [groups, setGroups] = useState<OptionGroup[]>(item?.optionGroups ?? []);
  const image = useRef<{ mediaType: string; base64Data: string } | null | undefined>(undefined);
  const imageRead = useRef<Promise<void> | null>(null);
  const imageReadVersion = useRef(0);
  const imageReadError = useRef('');
  const inventoryModeChanged = useRef(false);
  const [imagePreview, setImagePreview] = useState(item?.image ?? null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { imageReadVersion.current++; }, []);
  function changeMode(value: string) { inventoryModeChanged.current = true; setMode(value); setStock(''); setManual(''); }
  async function upload(file?: File) {
    if (!file) return;
    const version = ++imageReadVersion.current;
    imageRead.current = null;
    imageReadError.current = '';
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('請選擇 5 MB 以下的 JPEG 或 PNG 圖片'); return;
    }
    const reader = new FileReader();
    imageRead.current = new Promise<void>(resolve => {
      reader.onload = () => {
        if (version === imageReadVersion.current) {
          const result = reader.result as string;
          image.current = { mediaType: file.type, base64Data: result.slice(result.indexOf(',') + 1) };
          setImagePreview(result); setError('');
        }
        resolve();
      };
      reader.onerror = () => {
        if (version === imageReadVersion.current) { imageReadError.current = '圖片讀取失敗'; setError(imageReadError.current); }
        resolve();
      };
      reader.readAsDataURL(file);
    });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setError('');
    try {
      while (imageRead.current) {
        const pending = imageRead.current;
        await pending;
        if (imageRead.current === pending) imageRead.current = null;
      }
      if (imageReadError.current) throw new Error(imageReadError.current);
      await api(`/merchant/catalog/items${item ? `/${item.itemId}` : ''}`, item ? 'PUT' : 'POST', {
        name: data.get('name'), basePrice: amountInput(String(data.get('basePrice'))), categoryId: data.get('categoryId') || null,
        inventoryMode: mode, stockQuantity: mode === 'QUANTITY' && stock !== '' ? Number(stock) : undefined,
        stockQuantityUnchanged: !!item && !inventoryModeChanged.current && mode === item.inventoryMode && Number(stock) === item.stockQuantity,
        manuallySoldOut: mode === 'MANUAL_SOLD_OUT' && manual !== '' ? manual === 'sold-out' : undefined,
        image: image.current, optionGroups: groups,
      });
      form.reset(); await onSaved(); onCancel();
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  return <section><h2>{item ? '編輯品項' : '新增品項'}</h2><form onSubmit={submit}>
    <label>品項名稱<input name="name" defaultValue={item?.name} required /></label>
    <label>基礎單價<input name="basePrice" inputMode="numeric" defaultValue={item?.basePrice} required /></label>
    <label>分類<select name="categoryId" defaultValue={item?.categoryId ?? ''}><option value="">未分類</option>{categories.map((category) => <option key={category.categoryId} value={category.categoryId}>{category.name}</option>)}</select></label>
    <label>庫存模式<select value={mode} onChange={(event) => changeMode(event.target.value)} required><option value="">請選擇</option><option value="QUANTITY">數量模式</option><option value="MANUAL_SOLD_OUT">手動售完模式</option></select></label>
    {mode === 'QUANTITY' && <label>庫存數量<input type="number" min="0" step="1" required value={stock} onChange={(event) => setStock(event.target.value)} /></label>}
    {mode === 'MANUAL_SOLD_OUT' && <label>可售狀態<select value={manual} onChange={(event) => setManual(event.target.value)} required><option value="">請選擇</option><option value="sellable">可售</option><option value="sold-out">售完</option></select></label>}
    <label>品項圖片<input type="file" accept="image/jpeg,image/png" disabled={busy} onChange={(event) => upload(event.target.files?.[0])} /></label>
    <ItemImage image={imagePreview} name={item?.name ?? '品項'} />
    <button type="button" disabled={busy} onClick={() => { imageReadVersion.current++; imageRead.current = null; imageReadError.current = ''; image.current = null; setImagePreview(null); }}>移除圖片</button>
    <OptionEditor groups={groups} onChange={setGroups} />
    <button disabled={busy}>保存品項</button><button type="button" disabled={busy} onClick={onCancel}>取消</button>
    {error && <p role="alert">{error}</p>}
  </form></section>;
}

export function MerchantBackOffice() {
  const [catalog, setCatalog] = useState<MerchantCatalog | null>(null);
  const [editingItem, setEditingItem] = useState<MenuItem | null | undefined>(undefined);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function load() { setCatalog(await api<MerchantCatalog>('/merchant/catalog')); }
  useEffect(() => { load().catch((error: Error) => setError(error.message)); }, []);
  async function mutate(path: string, method: string, body?: unknown) {
    setError(''); setMessage('');
    try { await api(path, method, body); await load(); setMessage('資料已保存'); }
    catch (error) { setError((error as Error).message); }
  }
  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get('name');
    setError('');
    try {
      await api(`/merchant/catalog/categories${editingCategory ? `/${editingCategory.categoryId}` : ''}`, editingCategory ? 'PUT' : 'POST', { name });
      setEditingCategory(null); form.reset(); await load();
    } catch (error) { setError((error as Error).message); }
  }
  async function saveDiscount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('discount');
    if (value === '') { setError('固定減額須為非負整數'); return; }
    await mutate('/merchant/catalog/fixed-discount', 'PUT', { amount: amountInput(String(value)) });
  }
  if (!catalog) return <main><h1>商家後台</h1>{error ? <p role="alert">{error}</p> : <p role="status">載入中</p>}</main>;
  return <main><h1>{catalog.name} 商家後台</h1><a href="/">點餐前台</a><a href="/merchant/orders">子訂單管理</a>
    {!catalog.active && <p role="status">商家已停用，菜單資料僅供查看</p>}
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    <section><h2>品項</h2><button disabled={!catalog.active} onClick={() => setEditingItem(null)}>新增品項</button>
      <div className="item-grid">{catalog.items.map((item) => <article key={item.itemId}>
        <ItemImage image={item.image} name={item.name} /><h3>{item.name}</h3><p>NT${item.basePrice} · {item.category ?? '未分類'}</p>
        <p>{item.listed ? item.sellable ? '可售' : '售罄' : '已下架'}</p>
        <p>{item.inventoryMode === 'QUANTITY' ? `庫存 ${item.stockQuantity}` : '手動售完模式'}</p>
        {item.optionGroups.map((group, index) => <div key={group.optionGroupId ?? index}><p>選項群組 {index + 1}，可選 {group.minimumSelections} 至 {group.maximumSelections} 項</p><ul>{group.options.map((option, index) => <li key={option.optionId ?? index}>{option.name} +NT${option.surcharge}</li>)}</ul></div>)}
        <button disabled={!catalog.active} onClick={() => setEditingItem(item)}>編輯品項</button>
        <button disabled={!catalog.active} onClick={() => mutate(`/merchant/catalog/items/${item.itemId}/listing`, 'PATCH', { listed: !item.listed })}>{item.listed ? '下架' : '重新上架'}</button>
        <button disabled={!catalog.active} onClick={() => { if (window.confirm(`永久刪除「${item.name}」？`)) void mutate(`/merchant/catalog/items/${item.itemId}`, 'DELETE'); }}>永久刪除</button>
      </article>)}</div></section>
    {catalog.active && editingItem !== undefined && <ItemEditor key={editingItem?.itemId ?? 'new'} item={editingItem} categories={catalog.categories} onSaved={load} onCancel={() => setEditingItem(undefined)} />}
    <section><h2>分類</h2>{catalog.categories.map((category) => <article key={category.categoryId}><span>{category.name}</span>
      <button disabled={!catalog.active} onClick={() => setEditingCategory(category)}>編輯分類</button>
      <button disabled={!catalog.active} onClick={() => mutate(`/merchant/catalog/categories/${category.categoryId}`, 'DELETE')}>刪除分類</button></article>)}
      {catalog.active && <form key={editingCategory?.categoryId ?? 'new-category'} onSubmit={saveCategory}><label>分類名稱<input name="name" defaultValue={editingCategory?.name} required /></label><button>{editingCategory ? '保存分類' : '新增分類'}</button>{editingCategory && <button type="button" onClick={() => setEditingCategory(null)}>取消</button>}</form>}
    </section><section><h2>固定減額</h2><p>{catalog.fixedDiscount === null ? '未設定' : `NT$${catalog.fixedDiscount}`}</p>
      {catalog.active && <form key={catalog.fixedDiscount ?? 'unset'} onSubmit={saveDiscount} noValidate><label>固定減額<input name="discount" inputMode="numeric" defaultValue={catalog.fixedDiscount ?? ''} /></label><button>保存固定減額</button></form>}
    </section>
  </main>;
}

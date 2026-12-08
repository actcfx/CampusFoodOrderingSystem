// FR-01, FR-02, FR-29, FR-32, NFR-01 | AT-01–AT-05, AT-32, AT-34, AT-38
// UML: StudentAccount, MerchantAccount, AdministratorAccount; sequence-admin, UC_Login, UC_Register.
import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { api } from './api';
import type { Session } from './api';

export function RoleGate({ role, children }: { role: Session['role']; children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [error, setError] = useState('');
  useEffect(() => { api<Session | null>('/accounts/session').then(setSession).catch((error: Error) => setError(error.message)); }, []);
  if (error) return <main><p role="alert">{error}</p></main>;
  if (session === undefined) return <main><p role="status">載入中</p></main>;
  if (session?.role !== role) {
    const href = role === 'student' ? '/student/sign-in' : role === 'administrator' ? '/administration/sign-in' : '/merchant/sign-in';
    return <main><h1>請以{role === 'student' ? '學生' : role === 'administrator' ? '管理者' : '商家'}身分登入</h1><a href={href}>前往登入</a></main>;
  }
  return <>{children}</>;
}

export function SignIn({ role }: { role: Session['role'] }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const student = role === 'student';
  const title = student ? '學生登入' : role === 'merchant' ? '商家後台登入' : '後台管理系統登入';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const credentials = student
      ? { studentNumber: data.get('studentNumber'), password: data.get('password') }
      : { account: data.get('account'), password: data.get('password') };
    setBusy(true);
    setError('');
    try {
      const endpoint = student ? 'students' : role === 'merchant' ? 'merchants' : 'administrators';
      await api(`/accounts/${endpoint}/sign-in`, 'POST', credentials);
      window.location.assign(student ? '/' : role === 'merchant' ? '/merchant' : '/administration');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  return <main className="narrow"><h1>{title}</h1><form onSubmit={submit}>
    <label>{student ? '學號' : '帳號'}<input name={student ? 'studentNumber' : 'account'} autoComplete="username" required /></label>
    <label>密碼<input name="password" type="password" autoComplete="current-password" required /></label>
    <button disabled={busy}>登入</button>
    {error && <p role="alert">{error}</p>}
  </form>{student && <p><a href="/student/register">註冊學生帳號</a></p>}<p><a href="/">返回點餐前台</a></p></main>;
}

export function StudentRegistration() {
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError('');
    try {
      await api('/accounts/students', 'POST', { studentNumber: data.get('studentNumber'), nickname: data.get('nickname'), password: data.get('password') });
      form.reset();
      setCreated(true);
    } catch (error) { setError((error as Error).message); }
  }
  return <main className="narrow"><h1>註冊學生帳號</h1><form onSubmit={submit}>
    <label>學號<input name="studentNumber" autoComplete="username" required /></label>
    <label>暱稱<input name="nickname" autoComplete="nickname" required /></label>
    <label>密碼<input name="password" type="password" autoComplete="new-password" required /></label>
    <button>註冊</button>{error && <p role="alert">{error}</p>}
    {created && <p role="status">帳號已建立，可直接登入</p>}
  </form><p><a href="/student/sign-in">學生登入</a></p></main>;
}

interface Merchant { id: string; name: string; description: string; active: boolean; accounts: { account: string }[] }

export function Administration() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [editing, setEditing] = useState<Merchant | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [credentials, setCredentials] = useState<{ account: string; password: string } | null>(null);
  async function load() { setMerchants(await api<Merchant[]>('/administration/merchants')); }
  useEffect(() => { load().catch((error: Error) => setError(error.message)); }, []);
  async function saveMerchant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const information = { name: data.get('name'), account: data.get('account'), initialPassword: data.get('initialPassword'), description: data.get('description') };
    setError('');
    setMessage('');
    setCredentials(null);
    try {
      if (editing) {
        await api(`/administration/merchants/${editing.id}`, 'PATCH', { name: information.name, description: information.description });
      } else {
        const result = await api<{ accountCredentials: { account: string; password: string } }>('/administration/merchants', 'POST', information);
        setCredentials(result.accountCredentials);
      }
      setEditing(null);
      form.reset();
      setMessage('商家資料已保存');
      await load();
    } catch (error) { setError((error as Error).message); }
  }
  async function deactivate(merchant: Merchant) {
    try { await api(`/administration/merchants/${merchant.id}/deactivate`, 'PATCH'); await load(); }
    catch (error) { setError((error as Error).message); }
  }
  async function addAdministrator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await api('/administration/administrators', 'POST', { account: data.get('account'), password: data.get('password') });
      form.reset(); setMessage('管理者帳號已建立'); setError('');
    } catch (error) { setError((error as Error).message); }
  }
  return <main><h1>後台管理系統</h1><a href="/">點餐前台</a>
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    <section><h2>商家</h2>{merchants.map((merchant) => <article key={merchant.id}>
      <h3>{merchant.name}</h3><p>{merchant.description}</p><p>{merchant.active ? '啟用中' : '已停用'}</p>
      <button onClick={() => { setEditing(merchant); setCredentials(null); }}>編輯</button>
      <button disabled={!merchant.active} onClick={() => deactivate(merchant)}>停用</button>
    </article>)}</section>
    <section><h2>{editing ? '編輯商家' : '新增商家'}</h2><form key={editing?.id ?? 'new'} onSubmit={saveMerchant}>
      <label>商家名稱<input name="name" defaultValue={editing?.name} required /></label>
      {!editing && <><label>登入帳號<input name="account" autoComplete="off" required /></label>
        <label>初始密碼<input name="initialPassword" type="password" autoComplete="new-password" required /></label></>}
      <label>簡介<textarea name="description" defaultValue={editing?.description} /></label>
      <button>保存商家</button>{editing && <button type="button" onClick={() => setEditing(null)}>取消編輯</button>}
    </form>{credentials && <div role="status"><p>請將以下登入憑證提供給商家</p><p>帳號 {credentials.account}</p><p>初始密碼 {credentials.password}</p><button onClick={() => setCredentials(null)}>關閉憑證</button></div>}</section>
    <section><h2>新增管理者</h2><form onSubmit={addAdministrator}>
      <label>登入帳號<input name="account" required /></label><label>密碼<input name="password" type="password" autoComplete="new-password" required /></label><button>新增管理者</button>
    </form></section>
  </main>;
}

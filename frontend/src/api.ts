// FR-01, FR-02, FR-06–FR-11, FR-32, NFR-01 | AT-01–AT-05, AT-10–AT-16, AT-38
// UML: web application boundary, Ordering System in sequence-admin and sequence-catalog.
export interface Session {
  role: 'student' | 'merchant' | 'administrator';
  accountId: string;
  merchantId?: string;
}

export const apiBase = window.location.port === '5173'
  ? `${window.location.protocol}//${window.location.hostname}:3000/api`
  : '/api';

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    method, credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(Array.isArray(result.message) ? result.message.join('、') : result.message || '操作失敗');
  return result;
}

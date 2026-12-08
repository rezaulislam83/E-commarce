import type { Lang } from '../../shared/types';

let activeCartSessionId: string | null = null;
let activeAdminToken: string | null = null;
let activeLangHeader: Lang = 'bn';

export function setApiLang(lang: Lang): void {
  activeLangHeader = lang;
}

export function setAdminAuthToken(token: string | null): void {
  activeAdminToken = token;
}

export function getAdminAuthToken(): string | null {
  return activeAdminToken;
}

export function getCartSessionId(): string | null {
  if (activeCartSessionId) return activeCartSessionId;
  try {
    const saved = window.sessionStorage.getItem('tg_cart_sid');
    if (saved) activeCartSessionId = saved;
  } catch {
    // ignore storage restriction
  }
  return activeCartSessionId;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { admin?: boolean } = {}
): Promise<T> {
  const { admin = false, headers = {}, body, ...rest } = options;
  const reqHeaders: Record<string, string> = {
    'X-Lang': activeLangHeader,
    'X-Requested-With': 'XMLHttpRequest',
    ...(headers as Record<string, string>),
  };

  if (!(body instanceof FormData) && body !== undefined && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  const cartSid = getCartSessionId();
  if (cartSid) {
    reqHeaders['X-Cart-Session'] = cartSid;
  }

  if (admin && activeAdminToken) {
    reqHeaders['Authorization'] = `Bearer ${activeAdminToken}`;
  }

  const res = await fetch(path, {
    ...rest,
    headers: reqHeaders,
    body,
    credentials: 'include',
  });

  const returnedSid = res.headers.get('X-Cart-Session');
  if (returnedSid) {
    activeCartSessionId = returnedSid;
    try {
      window.sessionStorage.setItem('tg_cart_sid', returnedSid);
    } catch {
      // ignore storage restriction
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg = typeof data === 'object' && data?.error ? String(data.error) : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { sanitizePayload } from '../../shared/commerce';
import type { CartItem, Lang } from '../../shared/types';
import { getStore } from '../config/db';

const bnLocale = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'locales/bn.json'), 'utf8')
) as Record<string, any>;
const enLocale = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'locales/en.json'), 'utf8')
) as Record<string, any>;

export const LOCALES: Record<Lang, Record<string, any>> = {
  bn: bnLocale,
  en: enLocale,
};

export function getServerMessage(lang: Lang, section: string, key: string): string {
  const dict = LOCALES[lang] ?? LOCALES.bn;
  return dict?.[section]?.[key] ?? LOCALES.en?.[section]?.[key] ?? key;
}

export interface RequestWithContext extends Request {
  lang: Lang;
  adminUser?: { username: string; token: string };
}

/**
 * Resolve active language from query, header, cookie, or store default.
 */
export function languageMiddleware(req: Request, res: Response, next: NextFunction): void {
  const queryLang = typeof req.query.lang === 'string' ? req.query.lang : '';
  const headerLang = typeof req.headers['x-lang'] === 'string' ? req.headers['x-lang'] : '';
  const cookieLang = typeof req.cookies?.tg_lang === 'string' ? req.cookies.tg_lang : '';
  const envDefault = process.env.DEFAULT_LANG === 'en' ? 'en' : 'bn';
  const storeDefault = getStore().settings.defaultLang || envDefault;

  const candidate = queryLang || headerLang || cookieLang || storeDefault;
  const resolved: Lang = candidate === 'en' ? 'en' : 'bn';
  (req as RequestWithContext).lang = resolved;

  if (queryLang === 'bn' || queryLang === 'en') {
    setCookieSafe(res, 'tg_lang', resolved, 30 * 24 * 60 * 60 * 1000);
  }
  next();
}

/**
 * Strip NoSQL operator keys ($...) and prototype pollution keys from inputs.
 */
export function sanitizeMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizePayload(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$') || key === '__proto__' || key === 'constructor') {
        delete req.query[key];
      }
    }
  }
  next();
}

/**
 * Emit cookies compatible with both localhost HTTP and HTTPS cross-site iframe previews.
 */
export function setCookieSafe(
  res: Response,
  name: string,
  value: string,
  maxAgeMs: number,
  httpOnly = false
): void {
  const isHttps = process.env.NODE_ENV === 'production';
  res.cookie(name, value, {
    maxAge: maxAgeMs,
    httpOnly,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    path: '/',
  });
}

// ---------- Admin Bearer Token Session Store (with Idle Timeout) ----------

interface AdminSession {
  username: string;
  createdAt: number;
  lastActiveAt: number;
}

const ADMIN_IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const adminSessions = new Map<string, AdminSession>();

export function createAdminToken(username: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  adminSessions.set(token, { username, createdAt: now, lastActiveAt: now });
  return token;
}

export function revokeAdminToken(token: string): void {
  adminSessions.delete(token);
}

export function getAdminFromToken(token: string | undefined): { username: string; token: string } | null {
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session) return null;
  const now = Date.now();
  if (now - session.lastActiveAt > ADMIN_IDLE_TIMEOUT_MS) {
    adminSessions.delete(token);
    return null;
  }
  session.lastActiveAt = now;
  return { username: session.username, token };
}

export function extractBearerToken(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return undefined;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const ctx = req as RequestWithContext;
  const token = extractBearerToken(req);
  const admin = getAdminFromToken(token);
  if (!admin) {
    res.status(401).json({
      error: getServerMessage(ctx.lang, 'errors', 'unauthorized'),
    });
    return;
  }
  ctx.adminUser = admin;
  next();
}

export const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    const lang = (req as RequestWithContext).lang || 'bn';
    res.status(429).json({
      error: getServerMessage(lang, 'errors', 'rateLimited'),
    });
  },
});

// ---------- Guest Cart Session Store ----------

interface GuestCartSession {
  items: CartItem[];
  couponCode: string | null;
  updatedAt: number;
}

const cartSessions = new Map<string, GuestCartSession>();

export function getOrCreateCartSession(req: Request, res: Response): { id: string; session: GuestCartSession } {
  const headerId = typeof req.headers['x-cart-session'] === 'string' ? req.headers['x-cart-session'].trim() : '';
  const cookieId = typeof req.cookies?.tg_cart_sid === 'string' ? req.cookies.tg_cart_sid.trim() : '';
  let sid = headerId || cookieId;
  if (!sid || !/^[a-f0-9-]{16,64}$/i.test(sid)) {
    sid = crypto.randomBytes(16).toString('hex');
    setCookieSafe(res, 'tg_cart_sid', sid, 14 * 24 * 60 * 60 * 1000, true);
  }
  let session = cartSessions.get(sid);
  if (!session) {
    session = { items: [], couponCode: null, updatedAt: Date.now() };
    cartSessions.set(sid, session);
  }
  session.updatedAt = Date.now();
  res.setHeader('X-Cart-Session', sid);
  return { id: sid, session };
}

export function clearCartSession(sid: string): void {
  const session = cartSessions.get(sid);
  if (session) {
    session.items = [];
    session.couponCode = null;
    session.updatedAt = Date.now();
  }
}

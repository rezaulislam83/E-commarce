import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { getStore, initDatabase } from './server/config/db';
import {
  getServerMessage,
  languageMiddleware,
  sanitizeMiddleware,
  type RequestWithContext,
} from './server/middleware/security';
import { apiRouter } from './server/routes/apiRoutes';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  // Security headers configured to allow iframe preview & Google Fonts
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeMiddleware);
  app.use(languageMiddleware);

  // Static uploaded images with long-term caching
  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      maxAge: '30d',
      etag: true,
    })
  );

  // SEO: robots.txt
  app.get('/robots.txt', (_req, res) => {
    const base = process.env.APP_URL || `http://localhost:${PORT}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
  });

  // SEO: dynamic bilingual sitemap.xml
  app.get('/sitemap.xml', (_req, res) => {
    const base = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
    const store = getStore();
    const staticPaths = ['/', '/products', '/track', '/about', '/contact', '/returns', '/privacy', '/faq'];
    const productPaths = store.products
      .filter((p) => p.active)
      .map((p) => `/product/${encodeURIComponent(p.slug)}`);

    const urls = [...staticPaths, ...productPaths]
      .map(
        (p) =>
          `  <url>\n    <loc>${base}${p}</loc>\n    <xhtml:link rel="alternate" hreflang="bn" href="${base}${p}?lang=bn" />\n    <xhtml:link rel="alternate" hreflang="en" href="${base}${p}?lang=en" />\n  </url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>`
      );
  });

  // REST API routes
  app.use('/api', apiRouter);

  // API 404 fallback
  app.use('/api', (req, res) => {
    const lang = (req as RequestWithContext).lang || 'bn';
    res.status(404).json({ error: getServerMessage(lang, 'errors', 'notFoundTitle') });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Centralized error handler (500)
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    console.error('[server error]', err.message);
    const lang = (req as RequestWithContext).lang || 'bn';
    res.status(500).json({ error: getServerMessage(lang, 'errors', 'serverErrorTitle') });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[taatghor] server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[taatghor] fatal startup error:', err);
  process.exit(1);
});

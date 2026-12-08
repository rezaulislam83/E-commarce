# তাঁতঘর — Taatghor (Bilingual Bangla/English Apparel E-Commerce)

Full-stack bilingual (বাংলা / English) clothing e-commerce storefront and shopkeeper admin console built with Node.js, Express, MongoDB/Mongoose (with automatic durable JSON store fallback when `MONGO_URI` is unset), React, Tailwind CSS, `multer` + `sharp`, `bcryptjs`, `helmet`, `express-rate-limit`, and `Chart.js`.

## Project Structure

```text
├── server.ts                       # Express entry point (API + SEO + Vite/dist)
├── server/
│   ├── config/                     # DB connector (MongoDB + JSON fallback) & seed data
│   ├── models/                     # Mongoose schemas (9 models)
│   ├── middleware/                 # Language, sanitization, rate limit, admin auth
│   ├── controllers/                # Storefront & Admin controllers
│   └── routes/                     # REST API router
├── shared/
│   ├── types.ts                    # Shared domain types
│   ├── commerce.ts                 # Pure pricing, coupon, phone, stock & CSV logic
│   └── commerce.test.ts            # Unit tests (node:test)
├── locales/
│   ├── bn.json                     # Complete Bengali UI & error dictionary
│   └── en.json                     # Complete English UI & error dictionary
├── src/                            # Mobile-first responsive bilingual UI + Admin panel
├── scripts/
│   ├── createAdmin.ts              # CLI admin creator
│   ├── seed.ts                     # Bilingual demo catalog seeder
│   └── backup.ts                   # Database snapshot backup utility
└── public/uploads/                 # Sharp-optimized images & thumbnails
```

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment** (copy `.env.example` to `.env`):
   ```env
   PORT=3000
   DEFAULT_LANG=bn
   MONGO_URI=
   SESSION_SECRET=replace-with-random-secret
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=
   ```
   Leave `MONGO_URI` empty for instant local persistence (`data/store.json`), or set a MongoDB Atlas URI for production.

3. **Create Admin Account** (either via CLI or using the first-run setup screen at `/admin`):
   ```bash
   npm run create-admin
   ```

4. **Seed Demo Data & Backup**:
   ```bash
   npm run seed
   npm run backup
   ```

5. **Run Development & Production**:
   ```bash
   npm run dev
   npm run build && npm start
   ```

## Deployment (Render / Railway)

1. Push repository to GitHub and create a new **Web Service** on Render or Railway.
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npm start`
4. **Environment Variables**: Set `NODE_ENV=production`, `PORT=3000`, `DEFAULT_LANG=bn`, `MONGO_URI`, `SESSION_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`.
5. Verify `/robots.txt`, `/sitemap.xml`, `/` (Storefront), and `/admin` (Shopkeeper Console).

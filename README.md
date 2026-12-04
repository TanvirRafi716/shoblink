<div align="center">
  <img src="./public/logo.png" alt="Shob Link Logo" width="72" />
  <h1>Shob Link</h1>
  <p><strong>Everything you make. One link.</strong></p>
  <p>
    A fast, modern link-in-bio platform for creators, builders, and businesses — with clean custom URLs, rich content blocks, real-time analytics, and secure coupon-based Pro subscriptions.
  </p>

  <p>
    <a href="https://www.shoblink.me" target="_blank"><strong>🌐 Live Demo: shoblink.me</strong></a>
    &nbsp;·&nbsp;
    <a href="https://www.shoblink.me/mayarahman" target="_blank"><strong>👤 Example Profile</strong></a>
    &nbsp;·&nbsp;
    <a href="https://www.shoblink.me/about" target="_blank"><strong>ℹ️ About</strong></a>
  </p>

  <p>
    <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" />
    <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
    <img alt="Neon Postgres" src="https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat-square&logo=postgresql&logoColor=black" />
    <img alt="Vercel" src="https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" />
  </p>
</div>

---

## Screenshots

### Landing Page
![Shob Link Landing Page](./docs/screenshots/home-desktop.png)

### Public Creator Profile (`shoblink.me/username`)
![Public Creator Profile](./docs/screenshots/public-profile.png)

### Sign Up & Login with Interactive Mascots
![Authentication Page](./docs/screenshots/auth-page.png)

### About Page
![About Shob Link](./docs/screenshots/about-page.png)

---

## Key Features

- **Clean Profile URLs (`shoblink.me/username`)**: HTML5 History routing with automatic SEO metadata, `robots.txt`, and a dynamic database-backed `/sitemap.xml`.
- **Rich Profile Customization**:
  - Multiple designer themes, custom gradients, background images, and solid colors.
  - 5 button styles (`fill`, `outline`, `soft`, `shadow`, `glass`), 3 button shapes, custom typography, and 4 page layouts (`classic`, `banner`, `split`, `grid`).
  - Selectable social icons with per-platform direct URLs and `mailto:` links.
- **Creator Content Blocks**:
  - **Featured Link & Scheduling**: Highlight your top link and schedule link visibility.
  - **Featured YouTube Video**: Paste a YouTube URL to automatically embed thumbnail & watch card.
  - **From My Feed**: 3-column photo gallery grid.
  - **Shop My Products**: Product cards with pricing and direct checkout links.
- **Real-Time Analytics**:
  - Live page views, total link clicks, click-through rate (CTR), daily charts (`7D` / `30D` / `90D`), traffic sources, device breakdown (`Mobile` / `Desktop` / `Tablet`), recent click feed, and CSV export.
- **Coupon-Based Pro Subscriptions**:
  - Server-side enforced Free vs Pro limits (Free: 1 link, 1 theme, classic layout, up to 2 social icons; Pro: unlimited links, all themes/backgrounds/layouts, video/feed/shop blocks, verified badge, branding toggle).
  - Atomic single-use or multi-use coupon redemption (`30d`, `90d`, `365d`, or Lifetime).
- **Security-First Backend**:
  - `scrypt` password hashing with timing-safe verification and dummy hash checks to prevent email enumeration.
  - `HMAC-SHA256` signed `HttpOnly; SameSite=Lax; Secure` session cookies.
  - CSRF origin verification, XSS/CSS injection sanitization (`sanitizeUrl`, `sanitizeImageUrl`, `sanitizeColor`), IDOR protection, per-IP rate limiting, and HTTP security headers (`HSTS`, `CSP`, `X-Frame-Options: DENY`).
  - Two-layer protected Admin Coupon Vault (`ADMIN_EMAIL` + separate timing-safe `ADMIN_PIN` passcode with `SameSite=Strict` vault cookie and brute-force rate limiting).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4, Lucide React, Pure SVG Charts |
| **Backend** | Node.js Vercel Serverless Functions (`api/*.ts`), `@vercel/node` |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) |
| **Security** | Node.js `crypto` (`scrypt`, `HMAC-SHA256`, `timingSafeEqual`), CSP & HSTS headers |
| **Hosting** | Vercel (`https://www.shoblink.me`) |

---

## Project Structure

```text
shoblinknew/
├── api/                     # Vercel Serverless Functions
│   ├── _lib/
│   │   ├── auth.ts          # Password hashing, HMAC cookies, CSRF, sanitization, rate limits
│   │   ├── db.ts            # Neon PostgreSQL connection & row mappers
│   │   └── plan.ts          # Free/Pro limits & admin authorization
│   ├── admin.ts             # PIN-locked admin coupon management API
│   ├── analytics.ts         # Real-time views, clicks, device & referrer aggregation
│   ├── auth.ts              # Signup, login, logout & session endpoint
│   ├── click.ts             # Page view & link click event tracker
│   ├── coupon.ts            # Atomic coupon redemption endpoint
│   ├── links.ts             # Link CRUD with server-side plan limits
│   ├── profile.ts           # Public profile lookup & authenticated updates
│   └── sitemap.ts           # Dynamic XML sitemap generator
├── db/
│   └── schema.sql           # PostgreSQL schema (users, profiles, links, analytics, coupons)
├── public/                  # Static assets, logo, favicon & robots.txt
├── src/
│   ├── components/          # UI primitives, charts, icons, navbar, ProfileView
│   ├── data/                # Themes, sample creators & curated image presets
│   ├── lib/api.ts           # Typed frontend API client
│   ├── pages/               # Landing, Auth, PublicProfile, About, Privacy & Dashboard
│   ├── App.tsx              # Clean path router with React.lazy code splitting
│   └── store.tsx            # Global app state & debounced Neon sync
├── .env.example             # Environment variable template (no real secrets)
├── vercel.json              # Security headers & SPA/API rewrites
└── vite.config.ts           # Vite configuration
```

---

## Local Setup

### 1. Clone & Install

```bash
git clone https://github.com/TanvirRafi716/shoblink.git
cd shoblink
npm install
```

### 2. Configure Database

1. Create a free PostgreSQL database on [Neon](https://neon.tech).
2. Run the SQL inside [`db/schema.sql`](./db/schema.sql) in the Neon SQL Editor.

### 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in your own values (never commit `.env.local`):

```env
DATABASE_URL="postgresql://user:password@ep-your-db.us-east-2.aws.neon.tech/neondb?sslmode=require"
AUTH_SECRET="your-random-32-char-secret-key"
ADMIN_EMAIL="admin@example.com"
ADMIN_PIN="your-strong-admin-passcode"
```

### 4. Run Locally

```bash
npm run dev
```

Or build for production:

```bash
npm run build
```

---

## Deployment

Deploy to [Vercel](https://vercel.com) and add `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PIN` in **Project Settings → Environment Variables**.

---

<div align="center">
  Live at <a href="https://www.shoblink.me"><strong>shoblink.me</strong></a>
</div>

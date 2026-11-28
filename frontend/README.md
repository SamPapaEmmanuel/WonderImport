# WonderImport — frontend

Next.js 16 (App Router) + TypeScript + Tailwind CSS 4. Auth is Supabase; all data comes from the NestJS API through one Axios instance.

## Setup

```bash
cp .env.example .env.local    # NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev                   # http://localhost:3000
```

In Supabase (Authentication → URL Configuration) set **Site URL** to `http://localhost:3000` and add `http://localhost:3000/auth/confirm` to **Redirect URLs**, so invitation and password-reset links land on the set-password screen.

### Account creation

The sign-in screen links to `/signup`, where people can create an account with their name, email and password. In Supabase **Authentication → Sign In / Providers**, enable **Allow new users to sign up** and the Email provider. Keep email confirmation enabled and add `http://localhost:3000/auth/confirm?flow=signup` to the allowed redirect URLs (and the corresponding URL for each deployed origin). The default confirmation template must use Supabase's confirmation URL, or a token-hash callback with `type=email` or `type=signup`.

After confirming their email, new accounts automatically receive **Viewer** access when the API loads their profile. Existing invitations retain their assigned roles, and disabled accounts stay disabled. Administrators can change a viewer's role in Settings → People. Signing up does not require a service-role key in the browser; use the project's publishable key in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

### Access over Wi-Fi

Run both the frontend and backend on your computer, then open the frontend's
printed Network URL on a device on the same Wi-Fi. Keep `NEXT_PUBLIC_API_URL`
pointing at `http://localhost:4000/api`: during development, Next.js proxies
browser requests through the frontend's `/api` path to that local API. The browser
therefore uses the same address as the page, and the API keeps verifying access tokens.
The dev server detects the computer's current IPv4 addresses instead of keeping a fixed IP list.

Use your WonderImport account password with your email address. Password-reset
and invitation emails also need the network address's `/auth/confirm` URL added
to Supabase's allowed Redirect URLs if you want to open those links on that device.
Production keeps using its configured API URL directly.

### iPhone access from anywhere

The app includes a standalone Home Screen manifest, an Apple touch icon, responsive
navigation, and safe-area spacing for the notch and home indicator. Internet is
required to sign in and use business data; there is no offline data cache.

For mobile data and use when the development computer is off, deploy both services:

1. Host `frontend/` on Vercel and `backend/` on Render (the API blueprint is in
   `../render.yaml`). Keep Supabase as the existing database and sign-in provider.
2. Before building the frontend, set `NEXT_PUBLIC_API_URL` to the deployed HTTPS
   API URL ending in `/api`, plus the existing Supabase URL and publishable key.
3. Set the API's `WEB_ORIGIN` to the deployed frontend's exact HTTPS origin.
4. In Supabase Authentication URL Configuration, set the Site URL to that frontend
   origin and allow its `/auth/confirm` and `/auth/confirm?flow=signup` URLs.
5. Open the deployed website in iPhone Safari and sign in. Choose Share > Add to
   Home Screen; enable Open as Web App if shown, then tap Add. The Home Screen app
   may ask you to sign in separately from Safari.

Use the development Network URL only for same-network testing; `localhost` on an
iPhone refers to the phone, not the development computer. See `../docs/RUNBOOK.md`
for the production environment variables and release process.

Isolated iPhone 14 Pro layout checks (WebKit, portrait/landscape, light/dark) use
mock API responses and do not create or change business records:

```bash
npx playwright install webkit
npm run test:mobile
```

These checks cover the sign-in layout, public manifest/icon metadata, dashboard
width, and touch menus. Validate the final hosted app on a physical iPhone too,
especially the keyboard, screen insets, file imports, and exports.

## Layout

```text
src/
  proxy.ts                 Next 16 proxy: refreshes the Supabase session, redirects signed-out users to /login
  app/
    (auth)/                sign-in, set password, email-link handler
    (app)/                 protected screens inside the application shell
  features/                business screens, one folder per domain
    auth/  dashboard/  settings/
    goods/                 list, filters (URL-synced), inline status and check-in, form and detail drawers
    dashboard/             key figures, shipping route, leading clients, recent goods (every figure links to its goods)
    clients/               list with profitability, client detail page
    imports/               upload with defaults, row-by-row review, commit, rows-to-fix download
    exports/  reports/     Excel downloads (Goods and Clients export their current view; Reports has presets)
    master-data/  lookups/
  components/
    ui/                    primitives: Button, Input, Select, Field, Panel, DataTable, Dialog, badges, states
    layout/                AppShell, Sidebar, Topbar, MobileNav, SessionGate, PageHeader
  lib/
    axios-instance.ts      token attach, refresh-once on 401, ApiError normalisation
    supabase/              browser, server and proxy clients
    format.ts status.ts roles.ts types.ts
  stores/                  Zustand: UI preferences, signed-in user
```

## Browser tests

```bash
npx playwright install chromium
E2E_BASE_URL=https://staging.example E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run test:e2e
```

Run against staging only; the tests create goods and imports. `e2e/a11y.spec.ts` fails on any serious or critical WCAG 2.1 AA issue.

## Security headers

`next.config.ts` sets a content security policy that only allows connections to this site, `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SUPABASE_URL`, so set those before `npm run build`.

## How the Goods workspace keeps state

The URL holds every filter, the sort, the page and the open good (`?good=<id>`), using exactly the API's query keys, so the same string is sent to `GET /api/goods`. Links can be shared, Back works, and the Excel export uses the same query. The last query is kept in session storage (Zustand) and restored when Goods is opened without one. Status moves and check-ins update the row immediately and roll back if the server refuses.

## Design tokens

Defined once in `src/app/globals.css` and exposed as Tailwind colours (`bg-fjord`, `text-ink-2`, `border-line`, …). Light and dark themes share the same names. See `docs/PHASE-0-DECISIONS.md` §7 and `docs/design/dashboard-preview.html`.

# RunWise Web Planner (`app.runwise.co.in`)

Interactive training plan builder, calendar preview, Supabase Auth sync, and plug-and-play Razorpay UPI checkout sharing the core engine in `../api/src/`.

## Local Development

```bash
cd web
npm install
npm run dev
```

Copy `web/.env.example` to `web/.env.local` with your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Deploying to `app.runwise.co.in` (Vercel / Cloudflare Pages)

Because `web/` imports TypeScript modules from `../api/src/`, deploy from the repository root with:
- **Build Command:** `cd web && npm install && npm run build`
- **Output Directory:** `web/dist`
- **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST`, `VITE_PAYMENTS_ENABLED`, `VITE_PAYMENTS_PROVIDER`, `VITE_PRICE_INR`
- **Custom Domain:** Point a `CNAME` (`app` → your Vercel/Cloudflare target) in `runwise.co.in` DNS.

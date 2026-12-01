# Hospitalia — Frontend

Single Next.js app serving both experiences:

| Route | Audience | Description |
| --- | --- | --- |
| `/admin/*` | Venue owners / staff | Admin dashboard (menu, plaques, loyalty, feedback, analytics, team, ...) |
| `/super-admin/*` | Platform operators | Multi-tenant control plane |
| `/v/[venueSlug]` | Guests | Customer QR / NFC table app (menu, ordering, loyalty, Wi-Fi, feedback, games) |

```bash
npm install
npm run dev     # http://localhost:3000  (redirects to /admin)
```

The API lives in `../backend` (Node.js + Express + MySQL).

## Production deployment (Hostinger static hosting)

The frontend is deployed as a **static export** (no Node.js process): https://mealora.infinitytechnohub.com

```bash
# NEXT_PUBLIC_API_BASE_URL must point at the production API when building
echo "NEXT_PUBLIC_API_BASE_URL=https://apimealora.infinitytechnohub.com/api/v1" > .env.production
STATIC_EXPORT=true npx next build     # writes ./out
# upload the contents of ./out to the site's web root (type: static)
```

* `public/.htaccess` rewrites `/v/<any-slug>` to one pre-rendered guest shell, so new venues work without a rebuild
  (the venue is loaded from the API in the browser).
* `/super-admin` is excluded from the production build: its source (`src/super-admin/`) is not part of this repo yet.
  Remove `src/app/super-admin` and `src/components/super-admin` before building, or add the missing folder.
* Plain `npm run dev` / `npm run build` (without `STATIC_EXPORT`) behave as before.

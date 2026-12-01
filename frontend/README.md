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

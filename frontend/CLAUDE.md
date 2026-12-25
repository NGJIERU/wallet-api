# frontend

Web app for the wallet API: React, TypeScript, Vite, React Router, TanStack Query and Tailwind CSS. Needs Node 22 or newer. Not deployed yet: Caddy still serves only `deploy/playground`.

```bash
npm ci             # once, and after package-lock.json changes
npm run dev        # http://localhost:5173, forwards API calls to http://localhost:8081 (docker compose up)
npm test           # Vitest, no backend needed
npm run build      # type check, then static files in dist/
```

- `index.html`: the single HTML page that loads `src/main.tsx`.
- `package.json`, `package-lock.json`: dependencies and the scripts above.
- `tsconfig.json`: TypeScript settings (strict).
- `vite.config.ts`: Vite plugins, test setup and the dev proxy for `/auth`, `/accounts`, `/transfers` and `/transactions` (target set by `API_URL`). Do not use those paths for pages.
- `public/`: files copied as they are (`favicon.svg`).
- `src/`: the app code.

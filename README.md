# CashFlow AI — Frontend

**Intelligence That Moves With You**

The React single-page application for CashFlow AI. It talks to the Spring Boot backend in
`S:\CHATBOT\llm-chatbot` over the `/api` REST API.

Built with **React 18, Vite 5, Axios, React Router 6, Recharts and react-markdown**; unit-tested
with **Vitest + React Testing Library**.

---

## Requirements

- Node.js **18+** (LTS recommended) and npm 9+
- The backend running at `http://localhost:8082` (see the backend README)

---

## Installation

```bash
npm install
```

---

## Environment Configuration

Copy `.env.example` to `.env` and adjust if needed.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | *(empty)* | Base URL of the backend API. Leave **empty** in development to use the Vite proxy. Set a full origin only for production builds served from a different origin. |
| `VITE_API_TARGET` | `http://localhost:8082` | Optional override for the dev proxy target. |

The values above are read by Vite and the dev server; never put secrets in `VITE_*` variables —
they are embedded in the client bundle.

---

## Development Startup

```bash
npm run dev
```

Starts the Vite dev server on **http://localhost:5173** (it will pick another port if 5173 is taken).

---

## API Proxy Explanation

In development, requests to `/api/*` are forwarded by the Vite dev server to the backend
(`VITE_API_TARGET`, default `http://localhost:8082`). The browser therefore only talks to
`http://localhost:5173`, so **no backend CORS configuration is required** and no cookies are needed —
authentication uses a JWT sent in the `Authorization: Bearer <token>` header.

This proxy is configured in [`vite.config.js`](./vite.config.js) and mirrors the backend routes
(`/api/auth`, `/api/chat`, `/api/conversations`, `/api/dashboard`, `/api/analytics`, `/api/reports`,
`/api/financial-profile`, `/api/transactions`, `/api/transaction-categories`, `/api/savings-goals`,
`/api/credit-cards`, `/api/loans`, `/api/investments`, `/api/business`, `/api/reminders`).

For a production build hosted on a different origin, set `VITE_API_BASE_URL` to the backend origin
and configure CORS on the server.

---

## Production Build

```bash
npm run build      # outputs static assets to dist/
npm run preview    # serve the built bundle locally to sanity-check it
```

Deploy the contents of `dist/` behind any static host / web server.

---

## Test Execution

```bash
npm test           # run the Vitest suite once (CI mode)
npm run test:watch # watch mode
```

Tests use Vitest with the jsdom environment and React Testing Library; setup lives in
`src/test/setup.js`.

---

## Application Routes

| Route | Page | Access |
|---|---|---|
| `/login` | Login | Public |
| `/register` | Register | Public |
| `/onboarding` | Onboarding (financial profile setup) | Authenticated |
| `/` | Home / AI Chat | Authenticated + onboarding complete |
| `/analytics` | Analytics | Authenticated |
| `/savings` | Savings Planner | Authenticated |
| `/transactions` | Transactions | Authenticated |
| `/credit-cards` | Credit Cards | Authenticated |
| `/loans` | Loans and EMI | Authenticated |
| `/investments` | Investments | Authenticated |
| `/business` | Business (customers, invoices, suppliers, bills) | Authenticated |
| `/reminders` | Smart Reminders | Authenticated |
| `/chat` | Chat / conversation view | Authenticated |
| `/settings` | Settings (profile, theme) | Authenticated |
| `*` | Redirect to `/` | — |

Authentication state is held in an `AuthContext` (token persisted in `localStorage`); an expired or
rejected token emits a `cf:auth-expired` event that returns the user to the login screen. Theme
preference is persisted under `cf_theme`.

---

## Project Structure

```text
llm-chatbot-frontend/
├── src/
│   ├── components/   # Shared UI (Sidebar, ChatWindow, LoadingIndicator, ...)
│   ├── context/      # Auth, Theme, FinancialProfile, Toast providers
│   ├── pages/        # Route pages (see table above)
│   ├── services/     # API clients (one per backend module) + axios instance
│   ├── styles/       # Global + responsive CSS
│   ├── test/         # Vitest setup
│   ├── utils/        # Formatting helpers and constants
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Known Limitations

- Mobile layouts are implemented but were not verified in a real browser during automated release checks.
- `react-router-dom` v6 carries published advisories; remediation requires a v6 → v7 major upgrade.
- No PDF export (the backend provides CSV only).

---

## Related

Backend API and database documentation: `S:\CHATBOT\llm-chatbot\README.md`.

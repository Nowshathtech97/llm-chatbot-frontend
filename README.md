# CashFlow AI — Frontend

React (Vite) frontend for the existing **LLM Chatbot** Spring Boot backend.

> Tagline: _Intelligence That Moves With You._

## Tech stack

- React 18 + Vite
- JavaScript (ES6+), plain CSS with design tokens
- Axios (centralised API layer with interceptors)
- React Router DOM (protected routing)
- Lucide React (icons)
- React Markdown + remark-gfm + rehype-highlight (rich AI responses)

## Backend

This app talks to the backend at `VITE_API_BASE_URL` (default `http://localhost:8082`).
The backend itself is **not** modified by this project.

| Feature | Endpoint | Method | Auth |
|---|---|---|---|
| Register | `/api/auth/register` | POST | public |
| Login | `/api/auth/login` | POST | public |
| Send message | `/api/chat` | POST | Bearer JWT |
| Create conversation | `/api/conversations` | POST | Bearer JWT |
| List conversations | `/api/conversations` | GET | Bearer JWT |
| Get conversation messages | `/api/conversations/{id}` | GET | Bearer JWT |
| Delete conversation | `/api/conversations/{id}` | DELETE | Bearer JWT |

## Getting started

```bash
cp .env.example .env      # optional, defaults already point to :8082
npm install
npm run dev               # http://localhost:5173
```

The backend must be running on `http://localhost:8082` with PostgreSQL available.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build into `dist/`
- `npm run preview` — preview the production build

## Branding asset

The logo mark is an inline SVG (`src/components/Logo.jsx`) and `public/favicon.svg`.
Drop your own logo at `public/logo.svg` and swap the `<Logo />` source if you want
to use a custom image instead.

## Notes on backend behaviour

- `/api/chat` returns a **complete** response (the backend does not support streaming).
- Sending a message with no `conversationId` auto-creates a conversation and titles it
  with the first message.
- There is **no** profile endpoint — the signed-in user is restored from the persisted
  login response.
- Unauthenticated / expired tokens are answered by the backend with HTTP **403**; the
  app treats both 401 and 403 as "session expired" and returns to the login screen.

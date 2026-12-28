# Scout Pro: football scouting platform

🇬🇧 English · 🇵🇱 [Polski](README.pl.md) · 🇩🇪 [Deutsch](README.de.md)

[![CI](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml)

> ▶️ **[Open the live demo](https://techniksawery.github.io/scout-pro-football-platform/)**
>
> Click any test account on the login screen. The demo runs without a server: a mock in the browser replaces the backend and data stays in `localStorage`. The interface is in Polish.

![Player profile with a scouting report](docs/demo.png)

A web platform for football clubs: a player database, scouting reports, AI-assisted analysis and match footage in one place.

## Features

- **Players:** adding, editing, searching and filtering, with a photo, position, club, height and preferred foot
- **Ratings from 1 to 20** for technique, speed, physicality, creativity and mentality
- **Scouting reports:** strengths, weaknesses, potential and a transfer recommendation (sign, monitor, discard), downloadable as PDF
- **AI analysis (Google Gemini):** player description, potential, training suggestions and comparison with known players. Without an API key a local generator is used, and the interface shows which one produced the result.
- **Video:** uploading and playing clips linked to a player
- **Watchlist:** a private list of followed players
- **Notifications** that open the relevant profile
- **Admin panel:** managing users and roles

## Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, plain CSS, Lucide Icons |
| Backend | Node.js, Express, TypeScript, Prisma, Multer |
| Database | SQLite; can be switched to PostgreSQL |
| AI | Google Gemini (`@google/generative-ai`) with a local fallback |

Module descriptions are in [`architecture.md`](architecture.md) (in Polish).

## Running

Requires Node.js 18 or newer.

```bash
npm run install:all
cp backend/.env.example backend/.env
```

Set the values in `backend/.env`:

| Variable | Meaning |
|---|---|
| `JWT_SECRET` | required, the server does not start without it; generate with `openssl rand -hex 32` |
| `DATABASE_URL` | `file:./dev.db` by default |
| `PORT` | `5000` by default |
| `GEMINI_API_KEY` | optional; when empty, the local generator is used |

Then create the database with sample data and start the application:

```bash
npm run db:migrate --prefix backend
npm run db:seed --prefix backend
npm run dev
```

Frontend: `http://localhost:5173`, backend: `http://localhost:5000`. A different backend address is set with `VITE_API_URL`. The demo runs locally with `VITE_DEMO=true npm run dev --prefix frontend`.

## Test accounts

They work in the demo and after loading the sample data. Do not use them in production.

| Role | Username | Password | Permissions |
|---|---|---|---|
| Admin | `admin` | `adminpassword` | everything, including user roles |
| Head Scout | `headscout` | `headpassword` | adding, editing and deleting players; editing all reports |
| Scout | `scout` | `scoutpassword` | adding players, own reports, watchlist |

## Tests

```bash
npx playwright install chromium   # once
npm run test:e2e
```

Playwright clicks through the demo and checks search, adding players, the PDF report, the admin panel, sign-up and the phone layout. CI runs the tests on every change.

## Author

Ksawery Bloch, [@TechniKsawery](https://github.com/TechniKsawery)

# Scout Pro – Platforma Scoutingowa dla Klubów Piłkarskich / Scout Pro – Scouting Platform for Football Clubs

[![CI](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml)

> 🔗 **Demo na żywo / Live demo:** https://techniksawery.github.io/scout-pro-football-platform/
>
> **PL:** Demo działa bez serwera: backend zastępuje atrapa w przeglądarce, a dane zostają w `localStorage`. Na ekranie logowania kliknij jedno z kont testowych.
> **EN:** The demo runs without a server: an in-browser mock replaces the backend and data stays in `localStorage`. Click any test account on the login screen.

## PL — Wersja polska

**Scout Pro** to profesjonalna platforma webowa dedykowana dla klubów piłkarskich, służąca do zarządzania bazą zawodników, tworzenia zaawansowanych raportów scoutingowych, śledzenia potencjału zawodników oraz archiwizacji materiałów wideo z meczów i treningów.

---

## 🌟 Główne funkcjonalności

1. **Moduł Zawodników (CRUD)**: Dodawanie, edycja i usuwanie zawodników wraz z ich danymi (pozycja, wiek, klub, wzrost, preferowana noga) oraz zdjęciem profilowym.
2. **Oceny Statystyk (1–20)**: Ocena pięciu kluczowych atrybutów: Technika, Szybkość, Fizyczność, Kreatywność, Mentalność. Wizualizacja na autorskim wykresie radarowym SVG.
3. **Raporty Scoutingowe**: Tworzenie raportów z mocnymi i słabymi stronami, oceną potencjału i rekomendacją transferową (KUP / OBSERWUJ / ODRZUĆ).
4. **Asystent AI (Google Gemini)**: Generowanie profilu opisowego gracza, automatyczna analiza potencjału, sugestie ścieżki treningowej oraz porównanie do znanych piłkarzy na podstawie dostępnych danych (z opcją użycia chmurowego API Gemini lub lokalnego generatora awaryjnego).
5. **System Wideo**: Wgrywanie i odtwarzanie plików wideo powiązanych z profilem zawodnika.
6. **Watchlist (Obserwowani)**: Przechowywanie wybranych zawodników na prywatnej liście obserwowanych.
7. **Powiadomienia z nawigacją**: Notyfikacje o nowych zawodnikach, raportach lub materiałach wideo; kliknięcie powiadomienia przekierowuje do odpowiedniego profilu.
8. **Eksport do PDF**: Generowanie profesjonalnego raportu w formacie PDF jednym kliknięciem.
9. **Panel Administratora**: Zarządzanie użytkownikami i rolami (Admin, Head Scout, Scout).
10. **Pomocnik Logowania**: Szybkie wypełnianie formularza logowania danymi testowymi z interfejsu.

---

## 💻 Stack technologiczny

* Frontend: React, TypeScript, Vite, Vanilla CSS, Lucide Icons
* Backend: Node.js, Express, TypeScript, Prisma ORM, Multer (upload plików)
* Baza danych: SQLite (możliwość konfiguracji pod PostgreSQL / Supabase)
* Sztuczna inteligencja: Google Gemini via `@google/generative-ai` (z wbudowanym awaryjnym generatorem lokalnym, jeśli brak klucza)

---

## 🚀 Instrukcja uruchomienia — krok po kroku

### Wymagania wstępne
* Node.js (zalecana wersja v18 lub nowsza)

### Krok 1 — instalacja zależności
W głównym katalogu projektu uruchom:
```bash
npm run install:all
```

### Krok 2 — konfiguracja pliku .env
W folderze `/backend` znajduje się plik `.env.example`. Skopiuj go do `.env` i dostosuj:
* PORT=5000
* DATABASE_URL="file:./dev.db"
* JWT_SECRET= (wymagane; bez niego serwer nie wystartuje – wygeneruj: `openssl rand -hex 32`)
* GEMINI_API_KEY="" (opcjonalnie; jeśli pusty, aplikacja użyje lokalnego generatora awaryjnego)

W panelu aplikacji (np. Analiza AI) dostępny jest wskaźnik informujący, czy analiza pochodzi z Gemini API (połączono) czy z trybu lokalnego (awaryjny).

### Krok 3 — migracja i seed bazy danych
Uruchom migracje i seed w katalogu backend:
```bash
npm run db:migrate --prefix backend
npm run db:seed --prefix backend
```

### Krok 4 — uruchomienie aplikacji
Z głównego katalogu monorepo:
```bash
npm run dev
```
* Frontend: http://localhost:5173
* Backend: http://localhost:5000

Inny adres backendu ustawisz zmienną `VITE_API_URL` (wzór: `frontend/.env.example`). Wersję demo uruchomisz lokalnie poleceniem `VITE_DEMO=true npm run dev --prefix frontend`.

## ✅ Testy

Testy automatyczne (Playwright) klikają wersję demo i sprawdzają wyszukiwarkę, dodawanie zawodników, raport PDF, panel administratora, rejestrację i widok na telefonie. Uruchamiają się też w CI przy każdej zmianie.

```bash
npx playwright install chromium   # raz
npm run test:e2e
```

---

## 🔐 Konta testowe (seed)

| Rola systemowa | E-mail | Login | Hasło | Uprawnienia |
|---:|---|---|---|---|
| Admin | admin@scoutpro.com | admin | adminpassword | Pełne uprawnienia: zarządzanie rolami, CRUD na zawodnikach |
| Head Scout | headscout@scoutpro.com | headscout | headpassword | Zatwierdzanie/edycja raportów, edycja i dodawanie zawodników |
| Scout | scout@scoutpro.com | scout | scoutpassword | Dodawanie zawodników, tworzenie raportów, watchlist (bez usuwania) |

---

## Licencja & notatki
Projekt przygotowany jako demo/rozwiązanie praktyczne. Dostosuj konfiguracje produkcyjne (sekrety, baza danych, CORS) przed wdrożeniem.

---

## EN — English version

# Scout Pro — Scouting Platform for Football Clubs

**Scout Pro** is a professional web platform designed for football clubs to manage a player database, create advanced scouting reports, track player potential, and store video footage from matches and trainings.

---

## 🌟 Key Features

1. **Players module (CRUD)**: Add, edit, and remove players with details (position, age, club, height, preferred foot) and profile photo.
2. **Stat Ratings (1–20)**: Rate five core attributes: Technique, Speed, Physicality, Creativity, Mentality. Visualized with a custom SVG radar chart.
3. **Scouting Reports**: Create reports highlighting strengths and weaknesses, potential level, and transfer recommendation (BUY / WATCH / REJECT).
4. **AI Assistant (Google Gemini)**: Generate descriptive player profiles, automatic potential analysis, training path suggestions, and comparisons to known players based on available data (supports cloud Gemini API or a local fallback generator).
5. **Video System**: Upload and play match/training videos linked to player profiles.
6. **Watchlist**: Save players to a private quick-access watchlist.
7. **Notifications with navigation**: Alerts for new players, reports, or videos — clicking a notification navigates directly to the relevant profile.
8. **PDF Export**: One-click generation of professional PDF scouting reports.
9. **Admin Panel**: Full user and role management (Admin, Head Scout, Scout).
10. **Login Helper**: Quick-fill login helper to auto-populate test accounts from the UI.

---

## 💻 Tech Stack

* Frontend: React, TypeScript, Vite, Vanilla CSS, Lucide Icons
* Backend: Node.js, Express, TypeScript, Prisma ORM, Multer (file upload)
* Database: SQLite (configurable to PostgreSQL / Supabase)
* AI: Google Gemini via `@google/generative-ai` (with local fallback generator if no key is provided)

---

## 🚀 Run instructions — step by step

### Prerequisites
* Node.js (recommended v18+)

### Step 1 — install dependencies
From the repository root:
```bash
npm run install:all
```

### Step 2 — configure .env
Copy `/backend/.env.example` to `/backend/.env` and set values:
* PORT=5000
* DATABASE_URL="file:./dev.db"
* JWT_SECRET= (required; the server will not start without it – generate: `openssl rand -hex 32`)
* GEMINI_API_KEY="" (optional — leave empty to use local fallback)

The UI includes an AI status badge showing whether analysis is from the cloud Gemini API or the local fallback.

### Step 3 — database migration & seed
Run:
```bash
npm run db:migrate --prefix backend
npm run db:seed --prefix backend
```

### Step 4 — run the app
From the root:
```bash
npm run dev
```
* Frontend: http://localhost:5173
* Backend: http://localhost:5000

Set `VITE_API_URL` to point at another backend (see `frontend/.env.example`). To run the demo locally: `VITE_DEMO=true npm run dev --prefix frontend`.

## ✅ Tests

Automated tests (Playwright) click through the demo and cover search, adding players, the PDF report, the admin panel, sign-up and the phone layout. They also run in CI on every change.

```bash
npx playwright install chromium   # once
npm run test:e2e
```

---

## 🔐 Test accounts (seeded)

| Role | Email | Username | Password | Permissions |
|---:|---|---|---|---|
| Admin | admin@scoutpro.com | admin | adminpassword | Full access: manage roles, CRUD players |
| Head Scout | headscout@scoutpro.com | headscout | headpassword | Approve/edit reports, add/edit players |
| Scout | scout@scoutpro.com | scout | scoutpassword | Add players, create reports, watchlist (no delete) |

---

## License & notes
This is a demo/practical project. Adjust production settings (secrets, DB, CORS) before deploying.

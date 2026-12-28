# Scout Pro: platforma scoutingowa dla klubów piłkarskich

🇬🇧 [English](README.md) · 🇵🇱 Polski · 🇩🇪 [Deutsch](README.de.md)

[![CI](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml)

> ▶️ **[Otwórz demo na żywo](https://techniksawery.github.io/scout-pro-football-platform/)**
>
> Na ekranie logowania kliknij jedno z kont testowych. Demo działa bez serwera: backend zastępuje atrapa w przeglądarce, a dane zostają w `localStorage`.

![Profil zawodnika z raportem scoutingowym](docs/demo.png)

Platforma webowa dla klubów piłkarskich: baza zawodników, raporty scoutingowe, analiza wspierana przez AI i nagrania z meczów w jednym miejscu.

## Funkcje

- **Zawodnicy:** dodawanie, edycja, wyszukiwanie i filtrowanie, ze zdjęciem, pozycją, klubem, wzrostem i preferowaną nogą
- **Oceny od 1 do 20:** technika, szybkość, fizyczność, kreatywność i mentalność
- **Raporty scoutingowe:** mocne i słabe strony, potencjał i rekomendacja transferowa (kup, obserwuj, odrzuć), do pobrania jako PDF
- **Analiza AI (Google Gemini):** opis zawodnika, potencjał, sugestie treningowe i porównanie do znanych piłkarzy. Bez klucza API działa generator lokalny, a interfejs pokazuje, skąd pochodzi wynik.
- **Wideo:** wgrywanie i odtwarzanie nagrań powiązanych z zawodnikiem
- **Obserwowani:** prywatna lista śledzonych zawodników
- **Powiadomienia**, które otwierają właściwy profil
- **Panel administratora:** użytkownicy i role

## Technologie

| Warstwa | Technologie |
|---|---|
| Frontend | React, TypeScript, Vite, czysty CSS, Lucide Icons |
| Backend | Node.js, Express, TypeScript, Prisma, Multer |
| Baza danych | SQLite, z możliwością przełączenia na PostgreSQL |
| AI | Google Gemini (`@google/generative-ai`) z lokalnym generatorem awaryjnym |

Opis modułów: [`architecture.md`](architecture.md).

## Uruchomienie

Wymagany jest Node.js 18 lub nowszy.

```bash
npm run install:all
cp backend/.env.example backend/.env
```

Ustaw wartości w `backend/.env`:

| Zmienna | Znaczenie |
|---|---|
| `JWT_SECRET` | wymagana, bez niej serwer nie wystartuje; wygeneruj: `openssl rand -hex 32` |
| `DATABASE_URL` | domyślnie `file:./dev.db` |
| `PORT` | domyślnie `5000` |
| `GEMINI_API_KEY` | opcjonalna; gdy pusta, działa generator lokalny |

Następnie utwórz bazę z danymi przykładowymi i uruchom aplikację:

```bash
npm run db:migrate --prefix backend
npm run db:seed --prefix backend
npm run dev
```

Frontend: `http://localhost:5173`, backend: `http://localhost:5000`. Inny adres backendu ustawia zmienna `VITE_API_URL`. Demo uruchomisz lokalnie poleceniem `VITE_DEMO=true npm run dev --prefix frontend`.

## Konta testowe

Działają w demo i po wczytaniu danych przykładowych. Nie używaj ich w wersji produkcyjnej.

| Rola | Login | Hasło | Uprawnienia |
|---|---|---|---|
| Admin | `admin` | `adminpassword` | wszystko, w tym role użytkowników |
| Head Scout | `headscout` | `headpassword` | dodawanie, edycja i usuwanie zawodników; edycja wszystkich raportów |
| Scout | `scout` | `scoutpassword` | dodawanie zawodników, własne raporty, lista obserwowanych |

## Testy

```bash
npx playwright install chromium   # raz
npm run test:e2e
```

Playwright klika wersję demo i sprawdza wyszukiwarkę, dodawanie zawodników, raport PDF, panel administratora, rejestrację i widok na telefonie. CI uruchamia testy przy każdej zmianie.

## Autor

Ksawery Bloch, [@TechniKsawery](https://github.com/TechniKsawery)

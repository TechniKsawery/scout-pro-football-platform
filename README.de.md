# Scout Pro: Scouting-Plattform für Fußballvereine

🇬🇧 [English](README.md) · 🇵🇱 [Polski](README.pl.md) · 🇩🇪 Deutsch

[![CI](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/TechniKsawery/scout-pro-football-platform/actions/workflows/ci.yml)

> ▶️ **[Live-Demo öffnen](https://techniksawery.github.io/scout-pro-football-platform/)**
>
> Klicke auf der Anmeldeseite auf eines der Testkonten. Die Demo läuft ohne Server: Eine Nachbildung im Browser ersetzt das Backend, die Daten bleiben im `localStorage`. Die Oberfläche ist auf Polnisch.

![Spielerprofil mit Scouting-Bericht](docs/demo.png)

Eine Webplattform für Fußballvereine: Spielerdatenbank, Scouting-Berichte, KI-gestützte Analyse und Spielaufnahmen an einem Ort.

## Funktionen

- **Spieler:** anlegen, bearbeiten, suchen und filtern, mit Foto, Position, Verein, Größe und starkem Fuß
- **Bewertungen von 1 bis 20** für Technik, Schnelligkeit, Physis, Kreativität und Mentalität
- **Scouting-Berichte:** Stärken, Schwächen, Potenzial und Transferempfehlung (verpflichten, beobachten, ablehnen), als PDF herunterladbar
- **KI-Analyse (Google Gemini):** Spielerbeschreibung, Potenzial, Trainingsvorschläge und Vergleich mit bekannten Spielern. Ohne API-Schlüssel arbeitet ein lokaler Generator, und die Oberfläche zeigt, woher das Ergebnis stammt.
- **Video:** Aufnahmen zu einem Spieler hochladen und abspielen
- **Merkliste:** private Liste beobachteter Spieler
- **Benachrichtigungen**, die das passende Profil öffnen
- **Administration:** Benutzer und Rollen verwalten

## Technologien

| Schicht | Technologien |
|---|---|
| Frontend | React, TypeScript, Vite, reines CSS, Lucide Icons |
| Backend | Node.js, Express, TypeScript, Prisma, Multer |
| Datenbank | SQLite, auf PostgreSQL umstellbar |
| KI | Google Gemini (`@google/generative-ai`) mit lokalem Ersatzgenerator |

Die Module beschreibt [`architecture.md`](architecture.md) (auf Polnisch).

## Starten

Benötigt Node.js 18 oder neuer.

```bash
npm run install:all
cp backend/.env.example backend/.env
```

Werte in `backend/.env` setzen:

| Variable | Bedeutung |
|---|---|
| `JWT_SECRET` | erforderlich, ohne sie startet der Server nicht; erzeugen mit `openssl rand -hex 32` |
| `DATABASE_URL` | Standard: `file:./dev.db` |
| `PORT` | Standard: `5000` |
| `GEMINI_API_KEY` | optional; wenn leer, arbeitet der lokale Generator |

Danach die Datenbank mit Beispieldaten anlegen und die Anwendung starten:

```bash
npm run db:migrate --prefix backend
npm run db:seed --prefix backend
npm run dev
```

Frontend: `http://localhost:5173`, Backend: `http://localhost:5000`. Eine andere Backend-Adresse wird mit `VITE_API_URL` gesetzt. Die Demo startet lokal mit `VITE_DEMO=true npm run dev --prefix frontend`.

## Testkonten

Sie funktionieren in der Demo und nach dem Laden der Beispieldaten. Nicht in der Produktion verwenden.

| Rolle | Benutzername | Passwort | Rechte |
|---|---|---|---|
| Admin | `admin` | `adminpassword` | alles, einschließlich Benutzerrollen |
| Head Scout | `headscout` | `headpassword` | Spieler anlegen, bearbeiten und löschen; alle Berichte bearbeiten |
| Scout | `scout` | `scoutpassword` | Spieler anlegen, eigene Berichte, Merkliste |

## Tests

```bash
npx playwright install chromium   # einmalig
npm run test:e2e
```

Playwright klickt sich durch die Demo und prüft Suche, Anlegen von Spielern, PDF-Bericht, Administration, Registrierung und Smartphone-Ansicht. Die CI führt die Tests bei jeder Änderung aus.

## Autor

Ksawery Bloch, [@TechniKsawery](https://github.com/TechniKsawery)

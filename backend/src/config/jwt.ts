// ==============================================================================
// JWT SECRET - brak bezpiecznych wartości domyślnych
// ==============================================================================
// Sekret MUSI pochodzić ze zmiennej środowiskowej JWT_SECRET. Odczyt jest "leniwy"
// (w momencie użycia), dzięki czemu nie zależy od kolejności ładowania dotenv.
// Aplikacja wywołuje assertJwtSecret() przy starcie i kończy pracę, gdy klucza brak.

// Dawne wartości domyślne / przykładowe z repozytorium - są publiczne, więc odrzucamy je.
const FORBIDDEN_SECRETS = new Set<string>([
  "super-secret-key-scout-pro-123!",
  "your_jwt_secret_here",
  "twoj_tajny_klucz",
  "your_jwt_secret",
]);

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('Brak JWT_SECRET w zmiennych środowiskowych. Ustaw go w pliku .env (np. `openssl rand -hex 32`).');
  }
  if (FORBIDDEN_SECRETS.has(secret)) {
    throw new Error('JWT_SECRET ma publicznie znaną wartość przykładową. Wygeneruj własny (np. `openssl rand -hex 32`).');
  }
  return secret;
}

/** Wywołaj raz przy starcie, tuż po dotenv.config(): bez klucza proces się nie uruchomi. */
export function assertJwtSecret(): void {
  try {
    getJwtSecret();
  } catch (err) {
    console.error(`[FATAL] ${(err as Error).message}`);
    process.exit(1);
  }
}

// Adres backendu (bez /api). Lokalnie wystarczy wartość domyślna; po wdrożeniu ustaw VITE_API_URL.
export const SERVER_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const API_URL = `${SERVER_URL}/api`;

/** Pełny adres zdjęcia lub wideo: pliki z uploadu leżą na serwerze, pozostałe adresy są już kompletne. */
export const assetUrl = (path: string): string => (path.startsWith('/') ? `${SERVER_URL}${path}` : path);

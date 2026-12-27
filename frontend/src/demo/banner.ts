/** Pasek informujący, że to demo bez serwera, z możliwością przywrócenia danych początkowych. */
export function showDemoBanner(repoUrl: string, onReset: () => void) {
  const bar = document.createElement('div');
  bar.setAttribute('role', 'note');
  bar.style.cssText =
    'position:fixed;left:12px;bottom:12px;z-index:5000;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;' +
    'max-width:calc(100vw - 24px);padding:8px 14px;border-radius:10px;background:#111827;color:#e5e7eb;' +
    'border:1px solid #374151;font:500 12.5px/1.5 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';

  const text = document.createElement('span');
  text.textContent = 'Wersja demo: dane przykładowe, zapisywane tylko w Twojej przeglądarce.';

  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Przywróć dane';
  reset.style.cssText = 'all:unset;cursor:pointer;color:#93c5fd;text-decoration:underline';
  reset.addEventListener('click', onReset);

  const code = document.createElement('a');
  code.href = repoUrl;
  code.target = '_blank';
  code.rel = 'noreferrer';
  code.textContent = 'Kod na GitHubie';
  code.style.cssText = 'color:#93c5fd;text-decoration:underline';

  bar.append(text, reset, code);
  document.body.append(bar);
}

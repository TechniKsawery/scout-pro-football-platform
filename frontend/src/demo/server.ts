// Atrapa backendu dla wersji demo (GitHub Pages nie uruchamia Node.js).
// Przechwytuje zapytania do API i odtwarza trasy z backend/src/routes na danych w localStorage.
import { API_URL } from '../config';
import { showDemoBanner } from './banner';
import { createDemoDb, type DemoDb, type DemoPlayer, type DemoUser, type Role } from './data';
import { reportPdf } from './pdf';

const STORAGE_KEY = 'scoutpro-demo-db';
const TOKEN_PREFIX = 'demo-user-';
const RATING_FIELDS = ['technique', 'speed', 'physicality', 'creativity', 'mentality'] as const;

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const load = (): DemoDb => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as DemoDb;
  } catch {
    // Uszkodzony zapis: zaczynamy od danych początkowych
  }
  return createDemoDb();
};

let db = load();

const save = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Brak miejsca (np. duże zdjęcie): zmiany działają do odświeżenia strony
  }
};

const now = () => new Date().toISOString();
const newest = <T extends { createdAt: string }>(items: T[]) =>
  [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const publicUser = ({ id, username, email, role, name }: DemoUser) => ({ id, username, email, role, name });

const latestReport = (playerId: number) =>
  newest(db.reports.filter((r) => r.playerId === playerId))
    .slice(0, 1)
    .map(({ potential, recommendation }) => ({ potential, recommendation }));
const withLatestReport = (player: DemoPlayer) => ({ ...player, reports: latestReport(player.id) });

const findPlayer = (id: number) => {
  const player = db.players.find((p) => p.id === id);
  if (!player) throw new HttpError(404, 'Zawodnik nie został znaleziony');
  return player;
};

const notify = (userIds: number[], playerId: number, message: string) =>
  userIds.forEach((userId) =>
    db.notifications.push({ id: db.nextId++, userId, playerId, message, read: false, createdAt: now() }));
const watchersOf = (playerId: number) => db.watchlist.filter((w) => w.playerId === playerId).map((w) => w.userId);

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new HttpError(400, 'Nie udało się odczytać pliku'));
    reader.readAsDataURL(file);
  });

/** Ten sam lokalny generator, którego backend używa bez klucza Gemini (backend/src/routes/ai.ts). */
function analyze(player: DemoPlayer) {
  const average = RATING_FIELDS.reduce((sum, field) => sum + player[field], 0) / RATING_FIELDS.length;
  const foot = player.preferredFoot === 'LEFT' ? 'lewa' : player.preferredFoot === 'RIGHT' ? 'prawa' : 'obie (obunożny)';

  const comparison = (() => {
    switch (player.position) {
      case 'ST': return player.speed >= 15 ? 'Kylian Mbappé, Erling Haaland' : 'Robert Lewandowski, Karim Benzema';
      case 'LW': case 'RW': return player.technique >= 16 ? 'Neymar, Lionel Messi' : 'Bukayo Saka, Vinícius Júnior';
      case 'CAM': case 'CM': case 'CDM': return player.creativity >= 16 ? 'Kevin De Bruyne, Luka Modrić' : 'Jude Bellingham, Declan Rice';
      case 'CB': case 'LB': case 'RB': return player.physicality >= 15 ? 'Virgil van Dijk, Rúben Dias' : 'Alphonso Davies, Trent Alexander-Arnold';
      default: return 'Manuel Neuer, Thibaut Courtois';
    }
  })();

  return {
    description:
      `${player.firstName} ${player.lastName} to ${player.age}-letni zawodnik występujący na pozycji ${player.position}. ` +
      `Technika użytkowa: ${player.technique}/20, ` +
      (player.speed >= 15 ? `nieprzeciętne przyspieszenie i dynamika (${player.speed}/20). ` : 'solidna motoryka i zrównoważone tempo gry. ') +
      `Dominująca noga: ${foot}. Wzrost: ${player.height} cm.`,
    potential:
      average >= 16 ? 'Klasa światowa (Elite). Szacowany potencjał rozwoju: 85–95%.'
        : average >= 13 ? 'Solidny zawodnik pierwszego składu (First Team). Szacowany potencjał rozwoju: 75–85%.'
          : 'Zawodnik rotacyjny (Squad Player). Szacowany potencjał rozwoju: 60–70%.',
    comparison,
    suggestions:
      '1. Siła eksplozywna oraz stabilizacja.\n' +
      '2. Podejmowanie decyzji pod presją czasu.\n' +
      '3. Analizy taktyczne: ustawianie się w fazie przejścia z obrony do ataku.',
    isMock: true,
  };
}

interface Context {
  user: DemoUser | null;
  query: URLSearchParams;
  json: Record<string, unknown>;
  form: FormData | null;
}

const requireUser = ({ user }: Context) => {
  if (!user) throw new HttpError(401, 'Sesja wygasła. Zaloguj się ponownie.');
  return user;
};
const requireAdmin = (ctx: Context) => {
  const user = requireUser(ctx);
  if (user.role !== 'ADMIN') throw new HttpError(403, 'Brak uprawnień. Wymagana rola administratora.');
  return user;
};
const session = (user: DemoUser) => ({ token: `${TOKEN_PREFIX}${user.id}`, user: publicUser(user) });

type Handler = (ctx: Context, id: number) => unknown;

const routes: [method: string, path: RegExp, handler: Handler][] = [
  ['POST', /^\/auth\/login$/, ({ json }) => {
    // Konta założone w demo nie mają zapisanego hasła, więc przyjmują dowolne.
    const user = db.users.find((u) => (u.email === json.email || u.username === json.email) && (!u.password || u.password === json.password));
    if (!user) throw new HttpError(401, 'Nieprawidłowe dane logowania');
    return session(user);
  }],
  ['POST', /^\/auth\/register$/, ({ json }) => {
    const [username, email, password, name] = ['username', 'email', 'password', 'name'].map((key) => String(json[key] ?? '').trim());
    if (password.length < 8) throw new HttpError(400, 'Hasło musi mieć co najmniej 8 znaków');
    if (db.users.some((u) => u.username === username || u.email === email)) {
      throw new HttpError(400, 'Użytkownik o takiej nazwie lub e-mailu już istnieje');
    }
    // Hasła nie zapisujemy: demo trzyma dane jawnie w localStorage, a sesja działa bez niego.
    const user: DemoUser = { id: db.nextId++, username, email, name: name || username, password: '', role: 'SCOUT', createdAt: now() };
    db.users.push(user);
    return session(user);
  }],
  ['GET', /^\/auth\/me$/, (ctx) => ({ user: publicUser(requireUser(ctx)) })],
  ['GET', /^\/auth\/users$/, (ctx) => {
    requireAdmin(ctx);
    return newest(db.users).map((u) => ({ ...publicUser(u), createdAt: u.createdAt }));
  }],
  ['PUT', /^\/auth\/users\/(\d+)\/role$/, (ctx, id) => {
    const admin = requireAdmin(ctx);
    if (admin.id === id) throw new HttpError(400, 'Nie możesz zmienić własnej roli');
    const user = db.users.find((u) => u.id === id);
    if (!user) throw new HttpError(404, 'Użytkownik nie istnieje');
    user.role = ctx.json.role as Role;
    return publicUser(user);
  }],

  ['GET', /^\/players$/, (ctx) => {
    requireUser(ctx);
    const get = (key: string) => (ctx.query.get(key) ?? '').trim().toLowerCase();
    const has = (value: string, phrase: string) => value.toLowerCase().includes(phrase);
    const search = get('search');
    return db.players
      .filter((p) =>
        (!get('position') || p.position.toLowerCase() === get('position')) &&
        has(p.nationality, get('country')) &&
        has(p.club, get('club')) &&
        p.age >= (Number(get('minAge')) || 0) &&
        p.age <= (Number(get('maxAge')) || Infinity) &&
        (!get('minPotential') || db.reports.some((r) => r.playerId === p.id && r.potential.toLowerCase() === get('minPotential'))) &&
        [p.firstName, p.lastName, `${p.firstName} ${p.lastName}`, p.club, p.nationality].some((value) => has(value, search)))
      .sort((a, b) => a.lastName.localeCompare(b.lastName, 'pl'))
      .map(withLatestReport);
  }],
  ['GET', /^\/players\/(\d+)$/, (ctx, id) => {
    requireUser(ctx);
    const authorOf = (authorId: number) => {
      const author = db.users.find((u) => u.id === authorId);
      return { username: author?.username, role: author?.role, name: author?.name ?? null };
    };
    return {
      ...findPlayer(id),
      reports: newest(db.reports.filter((r) => r.playerId === id)).map((r) => ({ ...r, author: authorOf(r.authorId) })),
      videos: newest(db.videos.filter((v) => v.playerId === id)),
    };
  }],
  ['POST', /^\/players$/, async (ctx) => {
    const user = requireUser(ctx);
    const text = (key: string) => String(ctx.form?.get(key) ?? '').trim();
    const [age, height] = [Number(text('age')), Number(text('height'))];
    if (!(age >= 1 && age <= 100) || !(height >= 50 && height <= 250)) {
      throw new HttpError(400, 'Wiek lub wzrost ma nieprawidłową wartość.');
    }
    const photo = ctx.form?.get('photo');
    if (photo instanceof File && !/^image\/(jpeg|png|webp)$/.test(photo.type)) {
      throw new HttpError(400, 'Tylko zdjęcia są dozwolone (jpeg, jpg, png, webp).');
    }
    const rating = (key: string) => Math.min(20, Math.max(1, Number(text(key)) || 10));
    const player: DemoPlayer = {
      id: db.nextId++, firstName: text('firstName'), lastName: text('lastName'), position: text('position'),
      age, club: text('club'), nationality: text('nationality'), height, preferredFoot: text('preferredFoot'),
      photoUrl: photo instanceof File ? await readAsDataUrl(photo) : null,
      technique: rating('technique'), speed: rating('speed'), physicality: rating('physicality'),
      creativity: rating('creativity'), mentality: rating('mentality'),
      creatorId: user.id, createdAt: now(),
    };
    db.players.push(player);
    notify(
      db.users.filter((u) => u.role !== 'SCOUT').map((u) => u.id), player.id,
      `Dodano nowego zawodnika: ${player.firstName} ${player.lastName} (${player.position}) przez ${user.username}`,
    );
    return player;
  }],

  ['POST', /^\/reports$/, (ctx) => {
    const user = requireUser(ctx);
    const player = findPlayer(Number(ctx.json.playerId));
    const text = (key: string) => (ctx.json[key] ? String(ctx.json[key]) : null);
    const report = {
      id: db.nextId++, playerId: player.id, authorId: user.id,
      strengths: text('strengths') ?? '', weaknesses: text('weaknesses') ?? '',
      potential: text('potential') ?? '', recommendation: text('recommendation') ?? '',
      aiDescription: text('aiDescription'), aiDevelopmentSuggestion: text('aiDevelopmentSuggestion'), aiComparison: text('aiComparison'),
      createdAt: now(),
    };
    db.reports.push(report);
    notify(watchersOf(player.id), player.id, `Nowy raport: ${player.firstName} ${player.lastName} (${user.name}).`);
    return report;
  }],
  ['DELETE', /^\/reports\/(\d+)$/, (ctx, id) => {
    const user = requireUser(ctx);
    const report = db.reports.find((r) => r.id === id);
    if (!report) throw new HttpError(404, 'Raport nie istnieje');
    if (user.role === 'SCOUT' && report.authorId !== user.id) throw new HttpError(403, 'Możesz usuwać tylko własne raporty');
    db.reports = db.reports.filter((r) => r.id !== id);
    return { message: 'Raport usunięty.' };
  }],
  ['GET', /^\/reports\/(\d+)\/pdf$/, (ctx, id) => {
    requireUser(ctx);
    const report = db.reports.find((r) => r.id === id);
    if (!report) throw new HttpError(404, 'Raport nie istnieje');
    return reportPdf(findPlayer(report.playerId), report, db.users.find((u) => u.id === report.authorId));
  }],

  ['POST', /^\/ai\/analyze$/, async (ctx) => {
    requireUser(ctx);
    await new Promise((resolve) => setTimeout(resolve, 700));
    return analyze(findPlayer(Number(ctx.json.playerId)));
  }],

  ['POST', /^\/videos\/upload$/, (ctx) => {
    const user = requireUser(ctx);
    const player = findPlayer(Number(ctx.form?.get('playerId')));
    const file = ctx.form?.get('video');
    if (!(file instanceof File) || !file.type.startsWith('video/')) throw new HttpError(400, 'Wybierz plik wideo.');
    const video = {
      id: db.nextId++, playerId: player.id, title: String(ctx.form?.get('title') ?? ''),
      videoUrl: URL.createObjectURL(file), uploadedById: user.id, createdAt: now(),
    };
    db.videos.push(video);
    notify(watchersOf(player.id), player.id, `Nowe nagranie „${video.title}”: ${player.firstName} ${player.lastName}.`);
    return video;
  }],

  ['GET', /^\/watchlist$/, (ctx) => {
    const user = requireUser(ctx);
    return db.watchlist.filter((w) => w.userId === user.id).map((w) => withLatestReport(findPlayer(w.playerId)));
  }],
  ['POST', /^\/watchlist$/, (ctx) => {
    const user = requireUser(ctx);
    const player = findPlayer(Number(ctx.json.playerId));
    if (!db.watchlist.some((w) => w.userId === user.id && w.playerId === player.id)) {
      db.watchlist.push({ userId: user.id, playerId: player.id });
    }
    return { message: 'Zawodnik dodany do listy obserwowanych.' };
  }],
  ['DELETE', /^\/watchlist\/(\d+)$/, (ctx, id) => {
    const user = requireUser(ctx);
    db.watchlist = db.watchlist.filter((w) => w.userId !== user.id || w.playerId !== id);
    return { message: 'Zawodnik usunięty z listy obserwowanych.' };
  }],

  ['GET', /^\/notifications$/, (ctx) => {
    const user = requireUser(ctx);
    return newest(db.notifications.filter((n) => n.userId === user.id));
  }],
  ['PUT', /^\/notifications\/(\d+)\/read$/, (ctx, id) => {
    const user = requireUser(ctx);
    const notification = db.notifications.find((n) => n.id === id && n.userId === user.id);
    if (!notification) throw new HttpError(404, 'Powiadomienie nie istnieje');
    notification.read = true;
    return notification;
  }],
  ['DELETE', /^\/notifications\/clear$/, (ctx) => {
    const user = requireUser(ctx);
    db.notifications = db.notifications.filter((n) => n.userId !== user.id || !n.read);
    return { message: 'Powiadomienia wyczyszczone.' };
  }],
];

async function handle(url: URL, basePath: string, init: RequestInit = {}): Promise<Response> {
  const method = init.method ?? 'GET';
  const path = url.pathname.slice(basePath.length);
  const token = new Headers(init.headers).get('Authorization')?.replace(`Bearer ${TOKEN_PREFIX}`, '');
  const ctx: Context = {
    user: db.users.find((u) => String(u.id) === token) ?? null,
    query: url.searchParams,
    json: typeof init.body === 'string' ? JSON.parse(init.body) : {},
    form: init.body instanceof FormData ? init.body : null,
  };

  try {
    for (const [routeMethod, pattern, handler] of routes) {
      const match = method === routeMethod && path.match(pattern);
      if (!match) continue;
      const result = await handler(ctx, Number(match[1]));
      if (method !== 'GET') save();
      return result instanceof Blob ? new Response(result) : Response.json(result);
    }
    throw new HttpError(404, 'Ta funkcja nie jest dostępna w wersji demo.');
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    return Response.json({ error: (error as Error).message }, { status });
  }
}

export function installDemoServer() {
  // Adresy blob: wygasają razem ze stroną, więc po odświeżeniu nagrań już nie ma
  db.videos = [];

  const api = new URL(API_URL);
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, window.location.href);
    return url.origin === api.origin && url.pathname.startsWith(`${api.pathname}/`)
      ? handle(url, api.pathname, init)
      : originalFetch(input, init);
  };

  showDemoBanner('https://github.com/TechniKsawery/scout-pro-football-platform', () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('token');
    db = createDemoDb();
    window.location.reload();
  });
}

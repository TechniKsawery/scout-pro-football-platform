// Dane startowe wersji demo. Konta i pierwsza trójka zawodników odpowiadają backend/prisma/seed.ts,
// pozostali zawodnicy są fikcyjni.

export type Role = 'ADMIN' | 'HEAD_SCOUT' | 'SCOUT';

export interface DemoUser {
  id: number;
  username: string;
  email: string;
  name: string;
  password: string;
  role: Role;
  createdAt: string;
}

export interface DemoPlayer {
  id: number;
  firstName: string;
  lastName: string;
  position: string;
  age: number;
  club: string;
  nationality: string;
  height: number;
  preferredFoot: string;
  photoUrl: string | null;
  technique: number;
  speed: number;
  physicality: number;
  creativity: number;
  mentality: number;
  creatorId: number;
  createdAt: string;
}

export interface DemoReport {
  id: number;
  playerId: number;
  authorId: number;
  strengths: string;
  weaknesses: string;
  potential: string;
  recommendation: string;
  aiDescription: string | null;
  aiDevelopmentSuggestion: string | null;
  aiComparison: string | null;
  createdAt: string;
}

export interface DemoVideo {
  id: number;
  playerId: number;
  title: string;
  videoUrl: string;
  uploadedById: number;
  createdAt: string;
}

export interface DemoNotification {
  id: number;
  userId: number;
  playerId: number | null;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface DemoDb {
  nextId: number;
  users: DemoUser[];
  players: DemoPlayer[];
  reports: DemoReport[];
  videos: DemoVideo[];
  watchlist: { userId: number; playerId: number }[];
  notifications: DemoNotification[];
}

/** Rysowana karta z inicjałami zamiast zdjęcia: demo nie pobiera obrazów z zewnątrz. */
const portrait = (initials: string, from: string, to: string): string => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
    `<rect width="400" height="300" fill="url(#g)"/>` +
    `<g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3"><path d="M200 0v300"/><circle cx="200" cy="150" r="62"/><path d="M0 70h64v160H0M400 70h-64v160h64"/></g>` +
    `<text x="200" y="174" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="800" font-size="68" fill="#fff">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

type Ratings = [technique: number, speed: number, physicality: number, creativity: number, mentality: number];

const player = (
  id: number,
  firstName: string,
  lastName: string,
  position: string,
  age: number,
  club: string,
  nationality: string,
  height: number,
  preferredFoot: string,
  ratings: Ratings,
  colors: [string, string],
): DemoPlayer => ({
  id, firstName, lastName, position, age, club, nationality, height, preferredFoot,
  photoUrl: portrait(firstName[0] + lastName[0], ...colors),
  technique: ratings[0], speed: ratings[1], physicality: ratings[2], creativity: ratings[3], mentality: ratings[4],
  creatorId: 2,
  createdAt: daysAgo(30 - id),
});

export const createDemoDb = (): DemoDb => ({
  nextId: 100,
  users: [
    { id: 1, username: 'admin', email: 'admin@scoutpro.com', name: 'System Admin', password: 'adminpassword', role: 'ADMIN', createdAt: daysAgo(60) },
    { id: 2, username: 'headscout', email: 'headscout@scoutpro.com', name: 'Sarah Chief', password: 'headpassword', role: 'HEAD_SCOUT', createdAt: daysAgo(58) },
    { id: 3, username: 'scout', email: 'scout@scoutpro.com', name: 'John Talent', password: 'scoutpassword', role: 'SCOUT', createdAt: daysAgo(45) },
  ],
  players: [
    player(1, 'Robert', 'Lewandowski', 'ST', 37, 'FC Barcelona', 'Polska', 185, 'RIGHT', [18, 14, 17, 15, 19], ['#7f1d1d', '#1e3a8a']),
    player(2, 'Bukayo', 'Saka', 'RW', 24, 'Arsenal', 'Anglia', 178, 'LEFT', [17, 18, 15, 18, 17], ['#b91c1c', '#7f1d1d']),
    player(3, 'Jude', 'Bellingham', 'CM', 22, 'Real Madryt', 'Anglia', 186, 'RIGHT', [18, 16, 18, 17, 19], ['#475569', '#1e293b']),
    player(4, 'Kacper', 'Wilczyński', 'CAM', 18, 'Orlęta Zabrze (demo)', 'Polska', 176, 'LEFT', [16, 14, 10, 17, 13], ['#0e7490', '#164e63']),
    player(5, 'Mateo', 'Ferrán', 'CB', 20, 'CD Marisma (demo)', 'Hiszpania', 191, 'RIGHT', [12, 13, 17, 9, 15], ['#a16207', '#713f12']),
    player(6, 'Oskar', 'Bielecki', 'GK', 21, 'Stal Podgórze (demo)', 'Polska', 194, 'RIGHT', [11, 10, 16, 9, 16], ['#15803d', '#14532d']),
    player(7, 'Noah', 'Lindqvist', 'LB', 19, 'IFK Norrhamn (demo)', 'Szwecja', 181, 'LEFT', [13, 18, 13, 12, 12], ['#1d4ed8', '#1e3a8a']),
    player(8, 'Tiago', 'Meireles', 'CDM', 23, 'SC Atlântida (demo)', 'Portugalia', 183, 'BOTH', [15, 12, 16, 13, 17], ['#7e22ce', '#3b0764']),
  ],
  reports: [
    {
      id: 1, playerId: 1, authorId: 2,
      strengths: 'Ustawianie się w polu karnym, wykończenie obiema nogami i głową, rzuty karne, profesjonalizm.',
      weaknesses: 'Spadek szybkości, mniejsza aktywność w wysokim pressingu.',
      potential: 'Squad Player', recommendation: 'MONITOR',
      aiDescription: 'Doświadczony napastnik o elitarnym wykończeniu i ustawianiu się w polu karnym.',
      aiDevelopmentSuggestion: 'Indywidualne zarządzanie obciążeniami i praca nad efektywnością w polu karnym.',
      aiComparison: 'Zlatan Ibrahimović, Karim Benzema',
      createdAt: daysAgo(12),
    },
    {
      id: 2, playerId: 3, authorId: 3,
      strengths: 'Prowadzenie piłki, dominacja fizyczna w środku pola, inteligencja boiskowa, bramki w ważnych momentach.',
      weaknesses: 'Czasem zbyt długo przetrzymuje piłkę, ryzyko żółtych kartek.',
      potential: 'Elite', recommendation: 'SIGN',
      aiDescription: 'Pomocnik box-to-box z dojrzałym podejmowaniem decyzji i świetnymi warunkami fizycznymi.',
      aiDevelopmentSuggestion: 'Dyscyplina pozycyjna, by oszczędzać siły i ograniczyć faule przed własnym polem karnym.',
      aiComparison: 'Zinédine Zidane, Steven Gerrard',
      createdAt: daysAgo(8),
    },
    {
      id: 3, playerId: 4, authorId: 3,
      strengths: 'Ostatnie podanie, gra między liniami, drybling na małej przestrzeni.',
      weaknesses: 'Siła w pojedynkach, praca w defensywie.',
      potential: 'First Team', recommendation: 'SIGN',
      aiDescription: null, aiDevelopmentSuggestion: null, aiComparison: null,
      createdAt: daysAgo(4),
    },
    {
      id: 4, playerId: 7, authorId: 2,
      strengths: 'Szybkość, wejścia oskrzydlające, wydolność.',
      weaknesses: 'Dośrodkowania, ustawianie się przy dalszym słupku.',
      potential: 'Development Needed', recommendation: 'MONITOR',
      aiDescription: null, aiDevelopmentSuggestion: null, aiComparison: null,
      createdAt: daysAgo(2),
    },
  ],
  videos: [],
  watchlist: [
    { userId: 1, playerId: 3 }, { userId: 1, playerId: 4 },
    { userId: 2, playerId: 4 }, { userId: 3, playerId: 7 },
  ],
  notifications: [1, 2, 3].flatMap((userId) => [
    { id: userId * 10 + 1, userId, playerId: 4, message: 'Nowy raport: Kacper Wilczyński (John Talent).', read: false, createdAt: daysAgo(4) },
    { id: userId * 10 + 2, userId, playerId: 7, message: 'Nowy raport: Noah Lindqvist (Sarah Chief).', read: false, createdAt: daysAgo(2) },
  ]),
});

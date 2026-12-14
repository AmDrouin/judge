/**
 * Development seed: fictional films, people, members, journal entries,
 * follows, a ciné-club with a live room and a few discussions.
 *
 * Every row is fictional (mockup v1 rule). The script wipes the application
 * tables first, so it can be re-run at will. It refuses to run in production.
 */
import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { sql } from 'drizzle-orm';
import { createDb } from '../client.js';
import * as s from '../schema/index.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed a production database.');
}

const url = process.env.DATABASE_URL ?? 'postgres://judge:judge@localhost:5432/judge';
const { db, client } = createDb(url, { max: 1 });

const DAY = 24 * 60 * 60 * 1000;
const isoDate = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

type FilmSeed = {
  title: string;
  year: number | null;
  /** Days from today, for upcoming releases. Wins over `year`. */
  releaseInDays?: number;
  runtime: number;
  genres: string[];
  overview: string;
  director: string;
  writer?: string;
  cast: [string, string][];
};

const films: FilmSeed[] = [
  {
    title: 'Les Heures Ambrées',
    year: 2019,
    runtime: 118,
    genres: ['Drame', 'Romance'],
    overview:
      "Une projectionniste de province découvre, dans les bobines d'un cinéma voué à la démolition, des lettres d'amour cachées depuis soixante ans.",
    director: 'Inès Marchetti',
    writer: 'Paul Verdier',
    cast: [
      ['Léa Fontaine', 'Mathilde'],
      ['Yanis Belkacem', 'Antoine'],
      ['Odile Brun', 'Madame Ricard'],
    ],
  },
  {
    title: 'Dernier Train pour Orsay',
    year: 2021,
    runtime: 104,
    genres: ['Thriller'],
    overview:
      'Un contrôleur de nuit a quatre-vingts minutes pour comprendre pourquoi un passager sans billet connaît son nom.',
    director: 'Hugo Lemaire',
    cast: [
      ['Samuel Okafor', 'Victor'],
      ['Léa Fontaine', "L'inconnue"],
      ['Marc Delorme', 'Le chef de gare'],
    ],
  },
  {
    title: 'Sel',
    year: 2017,
    runtime: 96,
    genres: ['Drame'],
    overview:
      "Sur l'île de Ré, deux sœurs que tout oppose reprennent le marais salant de leur père, et ses dettes.",
    director: 'Inès Marchetti',
    cast: [
      ['Odile Brun', 'Hélène'],
      ['Camille Sorel', 'Juliette'],
    ],
  },
  {
    title: 'Orbite Basse',
    year: 2023,
    runtime: 131,
    genres: ['Science-fiction', 'Drame'],
    overview:
      "À bord d'une station en fin de vie, une ingénieure doit choisir quel module sacrifier pour rentrer sur Terre.",
    director: 'Kenji Arakawa',
    writer: 'Nadia Haddad',
    cast: [
      ['Camille Sorel', 'Cmdt. Ilse Varga'],
      ['Samuel Okafor', 'Dr. Ben Adler'],
      ['Tomás Ibarra', 'Rui'],
    ],
  },
  {
    title: 'La Méthode Kessler',
    year: 2015,
    runtime: 112,
    genres: ['Comédie', 'Policier'],
    overview:
      'Un faussaire à la retraite accepte un dernier travail : copier un tableau qui, officiellement, n’a jamais existé.',
    director: 'Hugo Lemaire',
    cast: [
      ['Marc Delorme', 'Kessler'],
      ['Yanis Belkacem', 'Lucas'],
    ],
  },
  {
    title: 'Petites Lumières',
    year: 2022,
    runtime: 89,
    genres: ['Animation', 'Famille'],
    overview:
      'Une luciole qui a peur du noir part à la recherche de la dernière nuit sans lampadaires.',
    director: 'Nadia Haddad',
    cast: [
      ['Léa Fontaine', 'Lumi (voix)'],
      ['Tomás Ibarra', 'Grésil (voix)'],
    ],
  },
  {
    title: 'Fréquence Fantôme',
    year: 2020,
    runtime: 99,
    genres: ['Horreur', 'Mystère'],
    overview:
      "Une animatrice de radio pirate reçoit chaque nuit l'appel d'un auditeur qui décrit des morts… avant qu'elles n'arrivent.",
    director: 'Kenji Arakawa',
    cast: [
      ['Camille Sorel', 'Nora'],
      ['Marc Delorme', 'La voix'],
    ],
  },
  {
    title: 'Le Grand Calme',
    year: 2024,
    runtime: 142,
    genres: ['Drame', 'Historique'],
    overview: "1962. Un phare breton, trois gardiens, et un hiver où la mer ne s'est jamais levée.",
    director: 'Paul Verdier',
    cast: [
      ['Yanis Belkacem', 'Jean-Baptiste'],
      ['Samuel Okafor', 'Malo'],
      ['Odile Brun', 'Anne'],
    ],
  },
  {
    title: 'Tout Va Très Bien',
    year: 2018,
    runtime: 92,
    genres: ['Comédie'],
    overview:
      'Une famille ment à la grand-mère sur tout, pendant un week-end, pour lui cacher la faillite de la boulangerie.',
    director: 'Nadia Haddad',
    cast: [
      ['Odile Brun', 'Mamie Jo'],
      ['Tomás Ibarra', 'Romain'],
      ['Léa Fontaine', 'Inès'],
    ],
  },
  {
    title: 'Néon Mirage',
    year: 2025,
    runtime: 108,
    genres: ['Action', 'Science-fiction'],
    overview:
      'Dans une ville où la publicité est projetée dans les rêves, une coursière vend des nuits blanches au marché noir.',
    director: 'Kenji Arakawa',
    cast: [
      ['Camille Sorel', 'Vee'],
      ['Tomás Ibarra', 'Oskar'],
    ],
  },
  {
    title: 'Les Saisons de Marguerite',
    year: 2016,
    runtime: 125,
    genres: ['Drame', 'Biopic'],
    overview:
      "La vie d'une botaniste autodidacte, racontée à travers les quatre herbiers qu'elle a laissés.",
    director: 'Inès Marchetti',
    cast: [
      ['Odile Brun', 'Marguerite âgée'],
      ['Léa Fontaine', 'Marguerite jeune'],
    ],
  },
  {
    title: 'Contre-Champ',
    year: 2024,
    runtime: 101,
    genres: ['Documentaire'],
    overview:
      'Dix monteuses et monteurs racontent le plan qu’ils ont coupé et qu’ils regrettent encore.',
    director: 'Paul Verdier',
    cast: [],
  },
  // Upcoming releases, relative to the day the seed runs.
  {
    title: 'Marée Haute',
    year: null,
    releaseInDays: 9,
    runtime: 115,
    genres: ['Thriller', 'Drame'],
    overview:
      "Un village côtier est coupé du monde par une tempête. Le maire cache ce que l'eau a rapporté.",
    director: 'Hugo Lemaire',
    cast: [
      ['Samuel Okafor', 'Le maire'],
      ['Camille Sorel', 'Sergent Morvan'],
    ],
  },
  {
    title: 'Orbite Basse II',
    year: null,
    releaseInDays: 23,
    runtime: 138,
    genres: ['Science-fiction'],
    overview: 'Dix ans après le retour, une nouvelle station appelle à l’aide avec la voix d’Ilse.',
    director: 'Kenji Arakawa',
    cast: [
      ['Camille Sorel', 'Ilse Varga'],
      ['Tomás Ibarra', 'Rui'],
    ],
  },
  {
    title: 'La Dernière Séance de Mathilde',
    year: null,
    releaseInDays: 47,
    runtime: 110,
    genres: ['Drame', 'Romance'],
    overview: 'Suite des Heures Ambrées : le cinéma rouvre, mais une bobine manque.',
    director: 'Inès Marchetti',
    cast: [
      ['Léa Fontaine', 'Mathilde'],
      ['Yanis Belkacem', 'Antoine'],
    ],
  },
  {
    title: 'Chiens de Garde',
    year: null,
    releaseInDays: 80,
    runtime: 97,
    genres: ['Comédie', 'Policier'],
    overview: 'Deux vigiles de supermarché tombent sur le casse le plus mal organisé du siècle.',
    director: 'Hugo Lemaire',
    cast: [
      ['Marc Delorme', 'Gérard'],
      ['Yanis Belkacem', 'Sofiane'],
    ],
  },
];

const members = [
  { handle: 'camille', name: 'Camille D.', email: 'demo@judge.local', bio: 'Compte de démo.' },
  {
    handle: 'alice',
    name: 'Alice Martin',
    email: 'alice@judge.local',
    bio: 'Cinéphile du dimanche.',
  },
  {
    handle: 'bruno',
    name: 'Bruno Lefèvre',
    email: 'bruno@judge.local',
    bio: 'SF, horreur, et rien d’autre.',
  },
  { handle: 'chloe', name: 'Chloé Nguyen', email: 'chloe@judge.local', bio: 'Je note sévère.' },
  { handle: 'dimitri', name: 'Dimitri Roux', email: 'dimitri@judge.local', bio: null },
];
const DEMO_PASSWORD = 'judge-demo';

async function main() {
  await db.execute(sql`
    truncate table
      outbox_event, notification, film_embedding, entitlement,
      message, conversation, club_member, club,
      follow, user_film_state, journal_entry,
      credit, person, film, catalog_entity,
      verification, account, session, "user"
    restart identity cascade
  `);

  // People
  const personNames = new Set<string>();
  for (const f of films) {
    personNames.add(f.director);
    if (f.writer) personNames.add(f.writer);
    for (const [name] of f.cast) personNames.add(name);
  }
  const personIds = new Map<string, string>();
  for (const name of personNames) {
    const [entity] = await db.insert(s.catalogEntity).values({ kind: 'person' }).returning();
    await db.insert(s.person).values({ id: entity!.id, name });
    personIds.set(name, entity!.id);
  }

  // Films and credits
  const filmIds = new Map<string, string>();
  for (const f of films) {
    const [entity] = await db.insert(s.catalogEntity).values({ kind: 'film' }).returning();
    const id = entity!.id;
    filmIds.set(f.title, id);
    await db.insert(s.film).values({
      id,
      title: f.title,
      overview: f.overview,
      releaseDate:
        f.releaseInDays !== undefined
          ? isoDate(f.releaseInDays)
          : `${f.year}-${String((f.title.length % 12) + 1).padStart(2, '0')}-15`,
      runtimeMinutes: f.runtime,
      genres: f.genres,
    });
    await db
      .insert(s.credit)
      .values({ filmId: id, personId: personIds.get(f.director)!, role: 'director' });
    if (f.writer) {
      await db
        .insert(s.credit)
        .values({ filmId: id, personId: personIds.get(f.writer)!, role: 'writer' });
    }
    for (const [i, [name, character]] of f.cast.entries()) {
      await db.insert(s.credit).values({
        filmId: id,
        personId: personIds.get(name)!,
        role: 'cast',
        character,
        billingOrder: i,
      });
    }
    // Let the worker compute the embedding.
    await db
      .insert(s.outboxEvent)
      .values({ type: 'catalog.film_upserted', payload: { filmId: id } });
  }

  // Members (Better Auth "credential" accounts)
  const password = await hashPassword(DEMO_PASSWORD);
  const userIds = new Map<string, string>();
  for (const m of members) {
    const id = randomUUID();
    userIds.set(m.handle, id);
    await db.insert(s.user).values({ id, ...m, emailVerified: true });
    await db.insert(s.account).values({
      id: randomUUID(),
      accountId: id,
      providerId: 'credential',
      userId: id,
      password,
    });
  }
  const u = (handle: string) => userIds.get(handle)!;
  const f = (title: string) => filmIds.get(title)!;
  await db
    .update(s.user)
    .set({ role: 'admin' })
    .where(sql`handle = 'camille'`);

  // Follows: camille follows everyone, others follow a few people.
  const follows: [string, string][] = [
    ['camille', 'alice'],
    ['camille', 'bruno'],
    ['camille', 'chloe'],
    ['alice', 'camille'],
    ['alice', 'chloe'],
    ['bruno', 'alice'],
    ['chloe', 'bruno'],
    ['dimitri', 'camille'],
  ];
  await db
    .insert(s.follow)
    .values(follows.map(([a, b]) => ({ followerId: u(a), followeeId: u(b) })));

  // Journal entries [handle, film, daysAgo, rating, liked, review, spoilers]
  type Entry = [string, string, number, number | null, boolean, string | null, boolean];
  const entries: Entry[] = [
    [
      'camille',
      'Les Heures Ambrées',
      40,
      9,
      true,
      'Le plan final dans la cabine de projection, je ne m’en remets pas.',
      false,
    ],
    ['camille', 'Orbite Basse', 20, 8, true, null, false],
    ['camille', 'Sel', 12, 7, false, 'Beau, mais trop long dans son dernier tiers.', false],
    [
      'alice',
      'Les Heures Ambrées',
      30,
      10,
      true,
      'Chef-d’œuvre. Les lettres étaient écrites par Mme Ricard elle-même, quelle révélation.',
      true,
    ],
    [
      'alice',
      'Tout Va Très Bien',
      8,
      7,
      true,
      'J’ai ri du début à la fin, la grand-mère vole le film.',
      false,
    ],
    [
      'alice',
      'Le Grand Calme',
      3,
      9,
      true,
      'Quatre-vingt-dix minutes de silence qui en disent plus que tous les dialogues de l’année.',
      false,
    ],
    [
      'bruno',
      'Fréquence Fantôme',
      15,
      8,
      true,
      'La voix, c’était lui depuis le début : tout s’éclaire au second visionnage.',
      true,
    ],
    [
      'bruno',
      'Orbite Basse',
      6,
      9,
      true,
      'La meilleure SF française depuis longtemps. Le son de la station, wow.',
      false,
    ],
    [
      'bruno',
      'Néon Mirage',
      2,
      6,
      false,
      'Belle direction artistique, scénario en pilote automatique.',
      false,
    ],
    [
      'chloe',
      'Orbite Basse',
      9,
      5,
      false,
      'Ilse meurt pour rien à la fin, je trouve ça lâche.',
      true,
    ],
    ['chloe', 'La Méthode Kessler', 4, 7, false, 'Marc Delorme est impérial.', false],
    ['chloe', 'Contre-Champ', 1, 8, true, null, false],
    [
      'dimitri',
      'Petites Lumières',
      5,
      8,
      true,
      'Vu avec mes enfants, tout le monde a pleuré.',
      false,
    ],
  ];
  for (const [handle, title, daysAgo, rating, liked, review, spoilers] of entries) {
    const createdAt = new Date(Date.now() - daysAgo * DAY);
    const [row] = await db
      .insert(s.journalEntry)
      .values({
        userId: u(handle),
        filmId: f(title),
        watchedOn: isoDate(-daysAgo),
        rating,
        liked,
        review,
        containsSpoilers: spoilers,
        createdAt,
      })
      .returning();
    await db
      .insert(s.userFilmState)
      .values({
        userId: u(handle),
        filmId: f(title),
        watchCount: 1,
        lastWatchedOn: isoDate(-daysAgo),
        lastRating: rating,
        liked,
      })
      .onConflictDoNothing();
    void row;
  }
  // Watchlist
  for (const [handle, title] of [
    ['camille', 'Fréquence Fantôme'],
    ['camille', 'Marée Haute'],
    ['camille', 'Orbite Basse II'],
    ['alice', 'Orbite Basse II'],
  ] as const) {
    await db
      .insert(s.userFilmState)
      .values({ userId: u(handle), filmId: f(title), inWatchlist: true });
  }

  // A ciné-club with a room open right now and one scheduled next week.
  const [club] = await db
    .insert(s.club)
    .values({
      slug: 'salle-obscure',
      name: 'La Salle Obscure',
      description: 'Un film par semaine, on en parle ensemble le jeudi soir.',
      ownerId: u('alice'),
    })
    .returning();
  await db.insert(s.clubMember).values([
    { clubId: club!.id, userId: u('alice'), role: 'owner' },
    { clubId: club!.id, userId: u('camille'), role: 'member' },
    { clubId: club!.id, userId: u('bruno'), role: 'host' },
    { clubId: club!.id, userId: u('chloe'), role: 'member' },
  ]);
  const [room] = await db
    .insert(s.conversation)
    .values({
      kind: 'club_room',
      title: 'Séance : Orbite Basse',
      filmId: f('Orbite Basse'),
      clubId: club!.id,
      createdBy: u('bruno'),
      opensAt: new Date(Date.now() - 60 * 60 * 1000),
      closesAt: new Date(Date.now() + 3 * DAY),
    })
    .returning();
  await db.insert(s.message).values([
    {
      conversationId: room!.id,
      authorId: u('bruno'),
      body: 'Bienvenue ! On commence par vos premières impressions ?',
    },
    {
      conversationId: room!.id,
      authorId: u('chloe'),
      body: 'Le sacrifice d’Ilse à la fin m’a laissée froide.',
      containsSpoilers: true,
    },
    {
      conversationId: room!.id,
      authorId: u('alice'),
      body: 'Le travail sur le son est incroyable, même sans spoiler.',
    },
  ]);
  await db.insert(s.conversation).values({
    kind: 'club_room',
    title: 'Séance : Le Grand Calme',
    filmId: f('Le Grand Calme'),
    clubId: club!.id,
    createdBy: u('alice'),
    opensAt: new Date(Date.now() + 4 * DAY),
    closesAt: new Date(Date.now() + 5 * DAY),
  });

  // A film discussion thread
  const [thread] = await db
    .insert(s.conversation)
    .values({
      kind: 'film_thread',
      title: 'Qui a écrit les lettres ?',
      filmId: f('Les Heures Ambrées'),
      createdBy: u('alice'),
    })
    .returning();
  await db.insert(s.message).values([
    {
      conversationId: thread!.id,
      authorId: u('alice'),
      body: 'Pour moi c’est évident : Madame Ricard.',
      containsSpoilers: true,
    },
    {
      conversationId: thread!.id,
      authorId: u('camille'),
      body: 'Je pensais au premier projectionniste, avant la scène de la cave.',
    },
  ]);

  console.log(
    `Seeded ${films.length} films, ${personNames.size} people, ${members.length} members (password: ${DEMO_PASSWORD}).`,
  );
}

try {
  await main();
} finally {
  await client.end();
}

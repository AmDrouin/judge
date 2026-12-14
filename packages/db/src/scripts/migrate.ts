import { runMigrations } from '../migrate.js';

const url = process.env.DATABASE_URL ?? 'postgres://judge:judge@localhost:5432/judge';
await runMigrations(url);
console.log('Migrations applied.');

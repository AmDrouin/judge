import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDb, type Database } from '@judge/db';
import type { Env } from '../config/env.js';

/** Injection token for the Drizzle client: `@InjectDb() private readonly db: Database`. */
export const DB = Symbol('DB');
export const InjectDb = () => Inject(DB);

@Injectable()
export class DatabaseConnection implements OnApplicationShutdown {
  readonly db: Database;
  private readonly close: () => Promise<void>;

  constructor(config: ConfigService<Env, true>) {
    const { db, client } = createDb(config.get('DATABASE_URL', { infer: true }));
    this.db = db;
    this.close = () => client.end({ timeout: 5 });
  }

  async onApplicationShutdown() {
    await this.close();
  }
}

@Global()
@Module({
  providers: [
    DatabaseConnection,
    { provide: DB, inject: [DatabaseConnection], useFactory: (c: DatabaseConnection) => c.db },
  ],
  exports: [DB],
})
export class DatabaseModule {}

export type { Database };

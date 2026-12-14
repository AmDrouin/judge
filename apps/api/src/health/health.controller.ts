import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { HealthResponse } from '@judge/shared';
import { InjectDb, type Database } from '../database/database.module.js';

@Controller()
export class HealthController {
  constructor(@InjectDb() private readonly db: Database) {}

  /** Liveness: the process answers. */
  @Get('health')
  checkHealth(): HealthResponse {
    return { status: 'ok' };
  }

  /** Readiness: the process can serve traffic, i.e. PostgreSQL answers. */
  @Get('ready')
  async checkReady(): Promise<HealthResponse> {
    try {
      await this.db.execute(sql`select 1`);
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Database unreachable');
    }
  }
}

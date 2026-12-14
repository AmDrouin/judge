import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { notification } from '@judge/db';
import type { Notification } from '@judge/shared';
import { InjectDb, type Database } from '../database/database.module.js';
import { Authenticated, CurrentViewer, type Viewer } from '../identity/auth.guard.js';

@Controller('v1/notifications')
@Authenticated()
export class NotificationsController {
  constructor(@InjectDb() private readonly db: Database) {}

  @Get()
  async list(@CurrentViewer() viewer: Viewer): Promise<Notification[]> {
    const rows = await this.db
      .select()
      .from(notification)
      .where(eq(notification.userId, viewer.id))
      .orderBy(desc(notification.createdAt))
      .limit(30);
    return rows.map((n) => ({
      id: n.id,
      type: n.type,
      payload: n.payload as Record<string, unknown>,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    }));
  }

  @Post('read-all')
  @HttpCode(204)
  async readAll(@CurrentViewer() viewer: Viewer) {
    await this.db
      .update(notification)
      .set({ readAt: new Date() })
      .where(and(eq(notification.userId, viewer.id), isNull(notification.readAt)));
  }
}

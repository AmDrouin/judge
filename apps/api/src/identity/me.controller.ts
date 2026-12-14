import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { user } from '@judge/db';
import type { Me } from '@judge/shared';
import { BillingService } from '../billing/billing.service.js';
import type { Env } from '../config/env.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { InjectDb, type Database } from '../database/database.module.js';
import { Authenticated, CurrentViewer, type Viewer } from './auth.guard.js';

const updateMeSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  bio: z.string().trim().max(280).nullable().optional(),
});

@Controller('v1')
export class MeController {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly billing: BillingService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Which sign-in methods are configured, so the login page shows only working buttons. */
  @Get('auth/providers')
  providers() {
    return {
      emailPassword: true,
      github: !!this.config.get('GITHUB_CLIENT_ID', { infer: true }),
      google: !!this.config.get('GOOGLE_CLIENT_ID', { infer: true }),
    };
  }

  @Get('me')
  @Authenticated()
  async me(@CurrentViewer() viewer: Viewer): Promise<Me> {
    const [row] = await this.db.select().from(user).where(eq(user.id, viewer.id));
    return {
      id: row!.id,
      handle: row!.handle,
      name: row!.name,
      email: row!.email,
      image: row!.image,
      bio: row!.bio,
      role: row!.role,
      plus: await this.billing.has(viewer.id),
    };
  }

  @Patch('me')
  @Authenticated()
  async update(
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(updateMeSchema)) body: z.infer<typeof updateMeSchema>,
  ) {
    await this.db
      .update(user)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(user.id, viewer.id));
    return this.me(viewer);
  }
}

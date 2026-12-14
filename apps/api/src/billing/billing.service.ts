import { Injectable } from '@nestjs/common';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { entitlement } from '@judge/db';
import { InjectDb, type Database } from '../database/database.module.js';

export const PLUS = 'judge_plus';

/**
 * Entitlements (what a member paid for), kept apart from roles (what a member
 * may moderate). A payment provider (Stripe…) would call `grant` from its
 * webhook; in this build only the development endpoint does.
 */
@Injectable()
export class BillingService {
  constructor(@InjectDb() private readonly db: Database) {}

  async has(userId: string, feature: string = PLUS): Promise<boolean> {
    const [row] = await this.db
      .select({ feature: entitlement.feature })
      .from(entitlement)
      .where(
        and(
          eq(entitlement.userId, userId),
          eq(entitlement.feature, feature),
          or(isNull(entitlement.expiresAt), gt(entitlement.expiresAt, new Date())),
        ),
      );
    return !!row;
  }

  async grant(userId: string, source: string, days = 30, feature: string = PLUS) {
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await this.db
      .insert(entitlement)
      .values({ userId, feature, source, expiresAt })
      .onConflictDoUpdate({
        target: [entitlement.userId, entitlement.feature],
        set: { expiresAt, source },
      });
  }

  async revoke(userId: string, feature: string = PLUS) {
    await this.db
      .delete(entitlement)
      .where(and(eq(entitlement.userId, userId), eq(entitlement.feature, feature)));
  }
}

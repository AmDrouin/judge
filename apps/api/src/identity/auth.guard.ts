import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import type { Auth } from './auth.js';

export const AUTH = Symbol('AUTH');

export type Viewer = {
  id: string;
  handle: string;
  name: string;
  email: string;
  image: string | null;
  role: 'member' | 'moderator' | 'admin';
};

type RequestWithViewer = Request & { viewer?: Viewer | null };

const REQUIRE_AUTH = 'judge:require-auth';
const REQUIRE_ROLE = 'judge:require-role';

/** The route needs a signed-in member (401 otherwise). */
export const Authenticated = () => SetMetadata(REQUIRE_AUTH, true);
/** The route needs one of these roles (RBAC, separate from paid entitlements). */
export const Roles = (...roles: Viewer['role'][]) => SetMetadata(REQUIRE_ROLE, roles);

/** The signed-in member, or null for an anonymous visitor. */
export const CurrentViewer = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<RequestWithViewer>().viewer ?? null,
);

/**
 * Global guard: resolves the Better Auth session from the cookie (if any) and
 * stores it on the request, then enforces @Authenticated() and @Roles().
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<RequestWithViewer>();
    req.viewer = null;
    if (req.headers.cookie || req.headers.authorization) {
      const result = await this.auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
      if (result) {
        const u = result.user as typeof result.user & { handle: string; role: Viewer['role'] };
        req.viewer = {
          id: u.id,
          handle: u.handle,
          name: u.name,
          email: u.email,
          image: u.image ?? null,
          role: u.role,
        };
      }
    }

    const targets = [ctx.getHandler(), ctx.getClass()];
    const roles = this.reflector.getAllAndOverride<Viewer['role'][] | undefined>(
      REQUIRE_ROLE,
      targets,
    );
    const needsAuth =
      this.reflector.getAllAndOverride<boolean | undefined>(REQUIRE_AUTH, targets) || !!roles;
    if (needsAuth && !req.viewer) throw new UnauthorizedException('Sign in required');
    if (roles && !roles.includes(req.viewer!.role))
      throw new ForbiddenException('Insufficient role');
    return true;
  }
}

import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { AuthnEnvVariables } from '../../authn/index.js';
import type {
  ActorPrincipal,
  ActorSessionResolverPort,
  AuthorizationDecision,
  AuthorizationEnginePort,
  Permission,
  ResourceScope,
  TenantId,
} from '../domain/policy.js';

export interface AuthzEnvVariables extends AuthnEnvVariables {
  actor: ActorPrincipal;
  authzDecision: AuthorizationDecision;
}

export function createAuthorizeMiddleware<TScope extends ResourceScope>(
  authorizationEngine: AuthorizationEnginePort,
  resolveScope: (c: Context<{ Variables: AuthzEnvVariables }>) => TScope,
  permission: Permission,
) {
  return createMiddleware<{ Variables: AuthzEnvVariables }>(async (c, next) => {
    const identity = c.get('identity');
    const scope = resolveScope(c);
    const decision = await authorizationEngine.authorize({
      identity,
      scope,
      permission,
    });
    c.set('actor', { kind: 'universal_user', identity });
    c.set('authzDecision', decision);
    await next();
  });
}

export function createRequireAnyActorMiddleware(actorSessionResolver: ActorSessionResolverPort) {
  return createMiddleware<{ Variables: AuthzEnvVariables }>(async (c, next) => {
    const actor = await actorSessionResolver.requireAnyActor(c.req.raw.headers);
    c.set('actor', actor);
    if (actor.kind === 'universal_user') {
      c.set('identity', actor.identity);
    }
    await next();
  });
}

export function createRequireActorForTenantMiddleware(
  actorSessionResolver: ActorSessionResolverPort,
  resolveTenantId: (c: Context<{ Variables: AuthzEnvVariables }>) => TenantId,
) {
  return createMiddleware<{ Variables: AuthzEnvVariables }>(async (c, next) => {
    const tenantId = resolveTenantId(c);
    const actor = await actorSessionResolver.requireActorForTenant(c.req.raw.headers, tenantId);
    c.set('actor', actor);
    if (actor.kind === 'universal_user') {
      c.set('identity', actor.identity);
    }
    await next();
  });
}

export function createAuthorizeActorMiddleware<
  TScope extends
    | { readonly kind: 'tenant'; readonly tenantId: TenantId }
    | {
        readonly kind: 'office';
        readonly tenantId: TenantId;
        readonly officeId: import('../domain/policy.js').OfficeId;
      },
>(
  authorizationEngine: AuthorizationEnginePort,
  actorSessionResolver: ActorSessionResolverPort,
  resolveScope: (c: Context<{ Variables: AuthzEnvVariables }>) => TScope,
  permission: Permission,
) {
  return createMiddleware<{ Variables: AuthzEnvVariables }>(async (c, next) => {
    const scope = resolveScope(c);
    const actor = await actorSessionResolver.requireActorForTenant(
      c.req.raw.headers,
      scope.tenantId,
    );
    const decision = await authorizationEngine.authorize({
      actor,
      scope,
      permission,
    });
    c.set('actor', actor);
    if (actor.kind === 'universal_user') {
      c.set('identity', actor.identity);
    }
    c.set('authzDecision', decision);
    await next();
  });
}

export function createRequireCustomerUserMiddleware(authorizationEngine: AuthorizationEnginePort) {
  return createMiddleware<{ Variables: AuthnEnvVariables }>(async (c, next) => {
    const identity = c.get('identity');
    await authorizationEngine.assertCustomerPrincipal(identity);
    await next();
  });
}

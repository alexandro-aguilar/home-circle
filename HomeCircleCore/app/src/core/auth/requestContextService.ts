import type { AccessProfile, PlatformRole, RequestContext, TenantRole } from '../domain/types';
import type { AuthPolicy } from './types';
import type { TokenVerifier } from './tokenVerifier';
import { badRequest, forbidden, unauthorized } from '../errors/appError';
import { AccessRepository } from '../users/accessRepository';

export class RequestContextService {
  private readonly tokenVerifier: TokenVerifier;

  private readonly accessRepository: AccessRepository;

  constructor(tokenVerifier: TokenVerifier, accessRepository: AccessRepository) {
    this.tokenVerifier = tokenVerifier;
    this.accessRepository = accessRepository;
  }

  async resolve(input: {
    authorizationHeader?: string;
    requestId: string;
    authPolicy: AuthPolicy;
    headers: Record<string, string | undefined>;
  }): Promise<RequestContext | undefined> {
    if (input.authPolicy.mode === 'public') {
      return undefined;
    }

    const token = this.extractBearerToken(input.authorizationHeader);
    const claims = await this.tokenVerifier.verify(token);
    const accessProfile = await this.accessRepository.findAccessProfileByIdentity({
      email: claims.email,
      cognitoSubject: claims.sub,
    });

    if (!accessProfile) {
      throw unauthorized('No HomeCircle account is associated with this identity.');
    }

    if (input.authPolicy.mode === 'platform') {
      return this.resolvePlatformContext(input.requestId, accessProfile, input.authPolicy.roles ?? ['platform_admin']);
    }

    return this.resolveTenantContext(
      input.requestId,
      accessProfile,
      input.headers,
      input.authPolicy.roles ?? ['tenant_admin']
    );
  }

  private extractBearerToken(authorizationHeader?: string): string {
    if (!authorizationHeader) {
      throw unauthorized();
    }

    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw unauthorized('Authorization header must use the Bearer scheme.');
    }

    return token;
  }

  private resolvePlatformContext(
    requestId: string,
    accessProfile: AccessProfile,
    allowedRoles: PlatformRole[]
  ): RequestContext {
    const matchedRole = accessProfile.platformRoles.find((role) => allowedRoles.includes(role));
    if (!matchedRole) {
      throw forbidden();
    }

    return {
      requestId,
      actorId: accessProfile.user.id,
      actorType: 'user',
      email: accessProfile.user.email,
      roles: accessProfile.platformRoles,
    };
  }

  private resolveTenantContext(
    requestId: string,
    accessProfile: AccessProfile,
    headers: Record<string, string | undefined>,
    allowedRoles: TenantRole[]
  ): RequestContext {
    const activeTenantRoles = accessProfile.tenantRoles.filter(
      (role) => role.status === 'active' || role.status === 'invited'
    );

    if (activeTenantRoles.length === 0) {
      throw forbidden('This account does not have an active tenant role.');
    }

    const requestedTenantId = headers['x-tenant-id'];
    const tenantId = requestedTenantId ?? this.inferTenantId(activeTenantRoles);
    const rolesForTenant = activeTenantRoles.filter((role) => role.tenantId === tenantId);

    if (rolesForTenant.length === 0) {
      throw forbidden('The selected tenant is not accessible to this account.');
    }

    const matchedRole = rolesForTenant.find((role) => allowedRoles.includes(role.role));
    if (!matchedRole) {
      throw forbidden();
    }

    return {
      requestId,
      actorId: accessProfile.user.id,
      actorType: 'user',
      email: accessProfile.user.email,
      tenantId,
      roles: rolesForTenant.map((role) => role.role),
    };
  }

  private inferTenantId(roles: AccessProfile['tenantRoles']): string {
    const uniqueTenantIds = [...new Set(roles.map((role) => role.tenantId))];
    if (uniqueTenantIds.length !== 1) {
      throw badRequest('x-tenant-id is required when the account is linked to multiple tenants.');
    }

    return uniqueTenantIds[0];
  }
}

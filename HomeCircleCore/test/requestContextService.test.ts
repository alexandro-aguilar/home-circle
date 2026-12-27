import { RequestContextService } from '../app/src/core/auth/requestContextService';
import type { TokenVerifier } from '../app/src/core/auth/tokenVerifier';
import type { AccessProfile } from '../app/src/core/domain/types';

describe('RequestContextService', () => {
  const tokenVerifier: TokenVerifier = {
    verify: jest.fn().mockResolvedValue({
      sub: 'identity-1',
      email: 'admin@homecircle.dev',
    }),
  };

  function buildAccessProfile(): AccessProfile {
    return {
      user: {
        id: 'user-1',
        email: 'admin@homecircle.dev',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      platformRoles: ['platform_admin'],
      tenantRoles: [
        {
          id: 'tenant-role-1',
          tenantId: 'tenant-1',
          userId: 'user-1',
          role: 'tenant_admin',
          status: 'active',
        },
      ],
    };
  }

  it('resolves tenant admin context from a valid bearer token', async () => {
    const accessRepository = {
      findAccessProfileByIdentity: jest.fn().mockResolvedValue(buildAccessProfile()),
    };

    const service = new RequestContextService(tokenVerifier, accessRepository as never);
    const context = await service.resolve({
      authorizationHeader: 'Bearer dev-token',
      requestId: 'request-1',
      authPolicy: { mode: 'tenant', roles: ['tenant_admin'] },
      headers: {},
    });

    expect(context).toEqual({
      requestId: 'request-1',
      actorId: 'user-1',
      actorType: 'user',
      email: 'admin@homecircle.dev',
      tenantId: 'tenant-1',
      roles: ['tenant_admin'],
    });
  });

  it('requires x-tenant-id when multiple tenant contexts exist', async () => {
    const accessRepository = {
      findAccessProfileByIdentity: jest.fn().mockResolvedValue({
        ...buildAccessProfile(),
        tenantRoles: [
          {
            id: 'tenant-role-1',
            tenantId: 'tenant-1',
            userId: 'user-1',
            role: 'tenant_admin',
            status: 'active',
          },
          {
            id: 'tenant-role-2',
            tenantId: 'tenant-2',
            userId: 'user-1',
            role: 'tenant_admin',
            status: 'active',
          },
        ],
      }),
    };

    const service = new RequestContextService(tokenVerifier, accessRepository as never);

    await expect(
      service.resolve({
        authorizationHeader: 'Bearer dev-token',
        requestId: 'request-2',
        authPolicy: { mode: 'tenant', roles: ['tenant_admin'] },
        headers: {},
      })
    ).rejects.toMatchObject({
      code: 'bad_request',
    });
  });
});

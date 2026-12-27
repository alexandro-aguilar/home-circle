import type { IdentityProvider } from '../app/src/core/identity/identityProvider';
import { TenantService, normalizeSlug } from '../app/src/modules/tenant/infrastructure/tenantService';

function createIdempotencyServiceStub() {
  return {
    execute: async <T>(input: { action: () => Promise<T> }) => input.action(),
  };
}

describe('normalizeSlug', () => {
  it('normalizes names into URL-safe slugs', () => {
    expect(normalizeSlug('  Sunset Towers Cluster  ')).toBe('sunset-towers-cluster');
  });

  it('removes unsupported characters and trims separators', () => {
    expect(normalizeSlug('@@ HomeCircle / North ##')).toBe('homecircle-north');
  });
});

describe('TenantService', () => {
  it('rejects tenant creation when the slug already exists', async () => {
    const identityProvider: IdentityProvider = {
      inviteUser: jest.fn().mockResolvedValue({ username: 'admin@homecircle.dev' }),
    };
    const tx = {
      drizzle: {
        select: jest.fn(() => ({
          from: jest.fn(() => ({
            where: jest.fn(() => ({
              limit: jest.fn().mockResolvedValue([{ id: 'tenant-1' }]),
            })),
          })),
        })),
      },
      query: jest.fn(),
    };
    const db = {
      drizzle: {} as never,
      query: jest.fn(),
      withTransaction: jest.fn(async (callback: (queryable: typeof tx) => Promise<unknown>) => callback(tx)),
      close: jest.fn(),
    };

    const service = new TenantService(db, identityProvider, createIdempotencyServiceStub() as never);

    await expect(
      service.createTenant({
        name: 'Sunset Towers',
        admin: { email: 'admin@homecircle.dev' },
        actor: {
          requestId: 'request-1',
          actorId: 'user-1',
          actorType: 'user',
          roles: ['platform_admin'],
        },
      })
    ).rejects.toThrow('A tenant with this slug already exists.');
  });

  it('rejects tenant admin invites when the tenant does not exist', async () => {
    const identityProvider: IdentityProvider = {
      inviteUser: jest.fn().mockResolvedValue({ username: 'admin@homecircle.dev' }),
    };
    const db = {
      drizzle: {
        select: jest.fn(() => ({
          from: jest.fn(() => ({
            where: jest.fn(() => ({
              limit: jest.fn().mockResolvedValue([]),
            })),
          })),
        })),
      },
      query: jest.fn(),
      withTransaction: jest.fn(),
      close: jest.fn(),
    };

    const service = new TenantService(db, identityProvider, createIdempotencyServiceStub() as never);

    await expect(
      service.inviteTenantAdmin({
        tenantId: 'tenant-missing',
        email: 'admin@homecircle.dev',
        actor: {
          requestId: 'request-2',
          actorId: 'user-1',
          actorType: 'user',
          roles: ['platform_admin'],
        },
      })
    ).rejects.toThrow('Tenant was not found.');

    expect(identityProvider.inviteUser).not.toHaveBeenCalled();
  });
});

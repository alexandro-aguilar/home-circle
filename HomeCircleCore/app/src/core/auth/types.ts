import type { PlatformRole, RequestContext, TenantRole } from '../domain/types';

export type AuthPolicy =
  | { mode: 'public' }
  | { mode: 'platform'; roles?: PlatformRole[] }
  | { mode: 'tenant'; roles?: TenantRole[] };

export interface ResolvedRequest {
  requestContext?: RequestContext;
}

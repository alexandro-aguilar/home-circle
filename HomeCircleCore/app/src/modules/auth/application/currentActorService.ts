import type { RequestContext } from '../../../core/domain/types';

export class CurrentActorService {
  async getCurrentActor(requestContext: RequestContext): Promise<{
    id: string;
    email: string;
    tenantId?: string;
    roles: string[];
  }> {
    return {
      id: requestContext.actorId,
      email: requestContext.email,
      tenantId: requestContext.tenantId,
      roles: requestContext.roles,
    };
  }
}

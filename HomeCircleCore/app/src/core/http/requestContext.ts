import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { getRuntimeServices } from '../application/runtimeServices';
import type { AuthPolicy } from '../auth/types';
import type { RequestContext } from '../domain/types';

export function normalizeHeaders(
  headers: APIGatewayProxyEventV2['headers'] | Record<string, string | undefined> | undefined
): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
}

export async function resolveRequestContext(
  event: APIGatewayProxyEventV2,
  requestId: string,
  authPolicy: AuthPolicy
): Promise<RequestContext | undefined> {
  const headers = normalizeHeaders(event.headers);

  return getRuntimeServices().requestContextService.resolve({
    authorizationHeader: headers.authorization,
    requestId,
    authPolicy,
    headers,
  });
}

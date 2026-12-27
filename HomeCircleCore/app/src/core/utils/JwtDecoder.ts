import { unauthorized } from '../errors/appError';

export interface DecodedJwt {
  sub?: string;
  email?: string;
  exp?: number;
  [key: string]: unknown;
}

export function decodeBearerToken(authorizationHeader?: string): DecodedJwt {
  const [, token] = (authorizationHeader ?? '').split(' ');
  if (!token) {
    throw unauthorized();
  }

  const parts = token.split('.');
  if (parts.length < 2) {
    throw unauthorized('JWT payload is missing.');
  }

  const payload = Buffer.from(parts[1], 'base64url').toString('utf8');
  const claims = JSON.parse(payload) as DecodedJwt;

  if (typeof claims.exp === 'number' && Math.floor(Date.now() / 1000) >= claims.exp) {
    throw unauthorized('JWT has expired.');
  }

  return claims;
}

import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { CognitoJwtVerifierSingleUserPool } from 'aws-jwt-verify/cognito-verifier';
import type { AuthenticatedIdentityClaims } from '../domain/types';
import { dependencyFailure, unauthorized } from '../errors/appError';
import type { Environment } from '../config/env';

export interface TokenVerifier {
  verify(token: string): Promise<AuthenticatedIdentityClaims>;
}

class InsecureLocalTokenVerifier implements TokenVerifier {
  async verify(token: string): Promise<AuthenticatedIdentityClaims> {
    if (!token.startsWith('dev:')) {
      throw unauthorized('Local tokens must use the dev: prefix.');
    }

    const payload = token.slice(4);
    const json = Buffer.from(payload, 'base64url').toString('utf8');
    const claims = JSON.parse(json) as AuthenticatedIdentityClaims;

    if (!claims.sub || !claims.email) {
      throw unauthorized('Local token is missing required claims.');
    }

    return claims;
  }
}

class CognitoTokenVerifier implements TokenVerifier {
  private readonly verifier: CognitoJwtVerifierSingleUserPool<{
    tokenUse: 'id';
    clientId?: string;
    userPoolId: string;
  }>;

  constructor(env: Environment) {
    if (!env.cognitoUserPoolId) {
      throw dependencyFailure('COGNITO_USER_POOL_ID must be configured for Cognito auth.');
    }

    this.verifier = CognitoJwtVerifier.create({
      userPoolId: env.cognitoUserPoolId,
      tokenUse: 'id',
      clientId: env.cognitoUserPoolClientId,
    });
  }

  async verify(token: string): Promise<AuthenticatedIdentityClaims> {
    const payload = await this.verifier.verify(token);
    const email = payload.email;
    if (!email) {
      throw unauthorized('The token does not contain an email claim.');
    }

    return {
      sub: payload.sub,
      email,
      emailVerified: payload.email_verified,
    };
  }
}

export function createTokenVerifier(env: Environment): TokenVerifier {
  if (env.authMode === 'insecure-local' || (env.stage === 'local' && env.allowInsecureLocalTokens)) {
    return new InsecureLocalTokenVerifier();
  }

  return new CognitoTokenVerifier(env);
}

import { randomBytes } from 'crypto';
import { AdminCreateUserCommand, CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import type { Environment } from '../config/env';
import { dependencyFailure } from '../errors/appError';

export interface InviteUserInput {
  email: string;
  displayName?: string;
}

export interface InviteUserResult {
  username: string;
}

export interface IdentityProvider {
  inviteUser(input: InviteUserInput): Promise<InviteUserResult>;
}

class InsecureLocalIdentityProvider implements IdentityProvider {
  async inviteUser(input: InviteUserInput): Promise<InviteUserResult> {
    return {
      username: input.email.trim().toLowerCase(),
    };
  }
}

class CognitoIdentityProviderService implements IdentityProvider {
  private readonly client: CognitoIdentityProviderClient;

  private readonly userPoolId: string;

  constructor(env: Environment) {
    if (!env.cognitoUserPoolId) {
      throw dependencyFailure('COGNITO_USER_POOL_ID must be configured for Cognito identity provisioning.');
    }

    this.client = new CognitoIdentityProviderClient({
      region: env.cognitoRegion,
    });
    this.userPoolId = env.cognitoUserPoolId;
  }

  async inviteUser(input: InviteUserInput): Promise<InviteUserResult> {
    const email = input.email.trim().toLowerCase();
    const username = email;

    await this.client.send(
      new AdminCreateUserCommand({
        UserPoolId: this.userPoolId,
        Username: username,
        TemporaryPassword: this.generateTemporaryPassword(),
        DesiredDeliveryMediums: ['EMAIL'],
        UserAttributes: [
          { Name: 'email', Value: email },
          { Name: 'email_verified', Value: 'false' },
          ...(input.displayName ? [{ Name: 'name', Value: input.displayName }] : []),
        ],
      })
    );

    return {
      username,
    };
  }

  private generateTemporaryPassword(): string {
    return `HomeCircle!${randomBytes(6).toString('hex')}`;
  }
}

export function createIdentityProvider(env: Environment): IdentityProvider {
  if (env.authMode === 'insecure-local' || (env.stage === 'local' && env.allowInsecureLocalTokens)) {
    return new InsecureLocalIdentityProvider();
  }

  return new CognitoIdentityProviderService(env);
}

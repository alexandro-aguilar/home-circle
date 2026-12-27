import { config as loadEnv } from 'dotenv';

loadEnv();

export type AuthMode = 'cognito' | 'insecure-local';

export interface Environment {
  stage: string;
  awsRegion: string;
  databaseUrl: string;
  cognitoUserPoolId?: string;
  cognitoUserPoolClientId?: string;
  cognitoRegion: string;
  authMode: AuthMode;
  allowInsecureLocalTokens: boolean;
  sqsNotificationQueueUrl?: string;
  idempotencyTtlHours: number;
}

function getRequired(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getOptional(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() !== '' ? value : undefined;
}

function getBoolean(name: string, defaultValue: boolean): boolean {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }

  return value.toLowerCase() === 'true';
}

function getNumber(name: string, defaultValue: number): number {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be a number.`);
  }

  return parsed;
}

let cachedEnv: Environment | undefined;

export function getEnv(): Environment {
  if (cachedEnv) {
    return cachedEnv;
  }

  const authMode = (process.env.AUTH_MODE ?? 'cognito') as AuthMode;
  cachedEnv = {
    stage: process.env.STAGE ?? 'local',
    awsRegion: process.env.AWS_REGION ?? 'us-east-1',
    databaseUrl: getRequired('DATABASE_URL'),
    cognitoUserPoolId: getOptional('COGNITO_USER_POOL_ID'),
    cognitoUserPoolClientId: getOptional('COGNITO_USER_POOL_CLIENT_ID'),
    cognitoRegion: process.env.COGNITO_AWS_REGION ?? process.env.AWS_REGION ?? 'us-east-1',
    authMode,
    allowInsecureLocalTokens: getBoolean('ALLOW_INSECURE_LOCAL_TOKENS', false),
    sqsNotificationQueueUrl: getOptional('SQS_NOTIFICATION_QUEUE_URL'),
    idempotencyTtlHours: getNumber('IDEMPOTENCY_TTL_HOURS', 24),
  };

  return cachedEnv;
}

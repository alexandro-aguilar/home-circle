import { getEnv } from '../config/env';

export default class Environment {
  static get STAGE(): string {
    return getEnv().stage;
  }

  static get AWS_REGION(): string {
    return getEnv().awsRegion;
  }

  static get DATABASE_URL(): string {
    return getEnv().databaseUrl;
  }

  static get POWERTOOLS_SERVICE_NAME(): string {
    return 'homecircle-backend';
  }

  static get PROJECT_NAME(): string {
    return 'HomeCircle';
  }
}

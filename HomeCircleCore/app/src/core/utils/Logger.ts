import { Logger as PowertoolsLogger } from '@aws-lambda-powertools/logger';
import Environment from './Environment';
import type ILogger from './ILogger';

export default class Logger implements ILogger {
  private readonly logger: PowertoolsLogger;

  constructor() {
    this.logger = new PowertoolsLogger({
      serviceName: Environment.POWERTOOLS_SERVICE_NAME,
    });
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.logger.info(message, context);
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.logger.debug(message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.logger.warn(message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.logger.error(message, context);
  }

  addContext(context: Record<string, unknown>): void {
    this.logger.appendKeys(context);
  }
}

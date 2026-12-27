import { Metrics } from '@aws-lambda-powertools/metrics';
import Environment from './Environment';

export default class MetricsService {
  private readonly metricsInstance: Metrics;

  constructor() {
    this.metricsInstance = new Metrics({
      namespace: Environment.PROJECT_NAME,
      serviceName: Environment.POWERTOOLS_SERVICE_NAME,
    });
  }

  get metrics(): Metrics {
    return this.metricsInstance;
  }
}

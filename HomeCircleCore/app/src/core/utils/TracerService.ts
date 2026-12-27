import { Tracer } from '@aws-lambda-powertools/tracer';
import Environment from './Environment';

export default class TracerService {
  private readonly tracerInstance: Tracer;

  constructor() {
    this.tracerInstance = new Tracer({
      serviceName: Environment.POWERTOOLS_SERVICE_NAME,
    });
  }

  get tracer(): Tracer {
    return this.tracerInstance;
  }
}

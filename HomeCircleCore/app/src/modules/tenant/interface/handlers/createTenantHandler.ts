import 'reflect-metadata';
import middy from '@middy/core';
import { logMetrics } from '@aws-lambda-powertools/metrics/middleware';
import { captureLambdaHandler } from '@aws-lambda-powertools/tracer/middleware';
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context } from 'aws-lambda';
import container from '../../config/container';
import types from '../../config/types';
import { resolveRequestContext } from '../../../../core/http/requestContext';
import { requestHandler } from '../../../../core/middleware/requestHandler';
import { requestValidator } from '../../../../core/middleware/requestValidator';
import { responseHandler } from '../../../../core/middleware/responseHandler';
import ILogger from '../../../../core/utils/ILogger';
import MetricsService from '../../../../core/utils/MetricsService';
import TracerService from '../../../../core/utils/TracerService';
import { createTenantSchema } from '../http/schemas';
import CreateTenantController from '../controllers/CreateTenantController';

const tracer = container.get<TracerService>(types.TracerService).tracer;
const metrics = container.get<MetricsService>(types.MetricsService).metrics;
const logger: ILogger = container.get(types.Logger);

export const handler = middy(
  async (event: APIGatewayProxyEventV2, context: Context): Promise<APIGatewayProxyResultV2<any>> => {
    logger.addContext({ requestId: context.awsRequestId });

    const requestContext = await resolveRequestContext(event, context.awsRequestId, {
      mode: 'platform',
      roles: ['platform_admin'],
    });
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const { name, slug, settings, admin } = body ?? {};

    const result = await container.get<CreateTenantController>(types.CreateTenantController).execute({
      name,
      slug,
      settings,
      admin,
      actor: requestContext!,
      idempotencyKey: event.headers['idempotency-key'] ?? event.headers['Idempotency-Key'],
    });

    return {
      statusCode: 201,
      body: result,
    };
  }
)
  .use(requestValidator(createTenantSchema))
  .use(requestHandler(metrics))
  .use(
    logMetrics(metrics, {
      captureColdStartMetric: true,
      throwOnEmptyMetrics: false,
    })
  )
  .use(captureLambdaHandler(tracer))
  .use(responseHandler());

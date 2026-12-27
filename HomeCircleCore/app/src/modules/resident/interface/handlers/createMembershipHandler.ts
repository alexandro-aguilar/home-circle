import 'reflect-metadata';
import middy from '@middy/core';
import { logMetrics } from '@aws-lambda-powertools/metrics/middleware';
import { captureLambdaHandler } from '@aws-lambda-powertools/tracer/middleware';
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context } from 'aws-lambda';
import container from '../../config/container';
import types from '../../config/types';
import { badRequest } from '../../../../core/errors/appError';
import { requestHandler } from '../../../../core/middleware/requestHandler';
import { requestValidator } from '../../../../core/middleware/requestValidator';
import { responseHandler } from '../../../../core/middleware/responseHandler';
import ILogger from '../../../../core/utils/ILogger';
import MetricsService from '../../../../core/utils/MetricsService';
import TracerService from '../../../../core/utils/TracerService';
import CreateMembershipController from '../controllers/CreateMembershipController';
import { createMembershipSchema } from '../http/schemas';

const tracer = container.get<TracerService>(types.TracerService).tracer;
const metrics = container.get<MetricsService>(types.MetricsService).metrics;
const logger: ILogger = container.get(types.Logger);

export const handler = middy(
  async (event: APIGatewayProxyEventV2, context: Context): Promise<APIGatewayProxyResultV2<any>> => {
    logger.addContext({ requestId: context.awsRequestId });

    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const { userId, unitId, role, startsAt, endsAt } = body ?? {};
    const tenantId = event.headers['x-tenant-id'] ?? event.headers['X-Tenant-Id'];

    if (!tenantId) {
      throw badRequest('x-tenant-id header is required.');
    }

    const result = await container.get<CreateMembershipController>(types.CreateMembershipController).execute({
      userId,
      unitId,
      role,
      startsAt,
      endsAt,
      tenantId,
    });

    return {
      statusCode: 201,
      body: result,
    };
  }
)
  .use(requestValidator(createMembershipSchema))
  .use(requestHandler(metrics))
  .use(
    logMetrics(metrics, {
      captureColdStartMetric: true,
      throwOnEmptyMetrics: false,
    })
  )
  .use(captureLambdaHandler(tracer))
  .use(responseHandler());

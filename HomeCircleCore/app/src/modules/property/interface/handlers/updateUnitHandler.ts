import 'reflect-metadata';
import middy from '@middy/core';
import { logMetrics } from '@aws-lambda-powertools/metrics/middleware';
import { captureLambdaHandler } from '@aws-lambda-powertools/tracer/middleware';
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context } from 'aws-lambda';
import container from '../../../admin/config/container';
import types from '../../../admin/config/types';
import { resolveRequestContext } from '../../../../core/http/requestContext';
import { requestHandler } from '../../../../core/middleware/requestHandler';
import { requestValidator } from '../../../../core/middleware/requestValidator';
import { responseHandler } from '../../../../core/middleware/responseHandler';
import ILogger from '../../../../core/utils/ILogger';
import MetricsService from '../../../../core/utils/MetricsService';
import TracerService from '../../../../core/utils/TracerService';
import UpdateUnitController from '../controllers/UpdateUnitController';
import { updateUnitSchema } from '../../../admin/interface/http/adminSchemas';

const tracer = container.get<TracerService>(types.TracerService).tracer;
const metrics = container.get<MetricsService>(types.MetricsService).metrics;
const logger: ILogger = container.get(types.Logger);

export const handler = middy(
  async (event: APIGatewayProxyEventV2, context: Context): Promise<APIGatewayProxyResultV2<any>> => {
    logger.addContext({ requestId: context.awsRequestId });

    const requestContext = await resolveRequestContext(event, context.awsRequestId, {
      mode: 'tenant',
      roles: ['tenant_admin'],
    });
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const unitId = event.pathParameters?.unitId ?? '';

    await container.get<UpdateUnitController>(types.UpdateUnitController).execute({
      ...body,
      unitId,
      tenantId: requestContext!.tenantId!,
      actor: requestContext!,
    });

    return {
      statusCode: 204,
    };
  }
)
  .use(requestValidator(updateUnitSchema))
  .use(requestHandler(metrics))
  .use(
    logMetrics(metrics, {
      captureColdStartMetric: true,
      throwOnEmptyMetrics: false,
    })
  )
  .use(captureLambdaHandler(tracer))
  .use(responseHandler());

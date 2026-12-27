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
import ListUnitsController from '../controllers/ListUnitsController';
import { listUnitsSchema } from '../../../admin/interface/http/adminSchemas';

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
    const propertyId = event.queryStringParameters?.propertyId;
    const result = await container.get<ListUnitsController>(types.ListUnitsController).execute({
      tenantId: requestContext!.tenantId!,
      propertyId,
    });

    return {
      statusCode: 200,
      body: result,
    };
  }
)
  .use(requestValidator(listUnitsSchema))
  .use(requestHandler(metrics))
  .use(
    logMetrics(metrics, {
      captureColdStartMetric: true,
      throwOnEmptyMetrics: false,
    })
  )
  .use(captureLambdaHandler(tracer))
  .use(responseHandler());

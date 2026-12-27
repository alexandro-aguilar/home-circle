import type { APIGatewayProxyEventV2 } from 'aws-lambda';

export default interface ParsedAPIGatewayProxyEventV2<TBody = unknown> extends Omit<APIGatewayProxyEventV2, 'body'> {
  body: TBody;
}

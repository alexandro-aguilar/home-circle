# Module/Core File Examples

Quick reference with minimal examples for every file in `app/src/core` and a concrete module (`app/src/modules/abilities`). Use it as a scaffold when cloning the architecture to new domains.

## Core layer (`app/src/core`)

- Config: [app/src/core/config/commonTypes.ts](app/src/core/config/commonTypes.ts) — DI symbols shared by all modules.

```typescript
export const commonTypes = {
  Logger: Symbol.for('Logger'),
  MetricsService: Symbol.for('MetricsService'),
  TracerService: Symbol.for('TracerService'),
};
```

- Middleware:
  - [app/src/core/middleware/requestHandler.ts](app/src/core/middleware/requestHandler.ts) — parses JSON body and attaches request metadata.

```typescript
const requestHandler = (metrics: Metrics) => ({
  before: async (request) => {
    metrics.addMetadata('request_id', request.context.awsRequestId);
    if (typeof request.event.body === 'string') request.event.body = JSON.parse(request.event.body);
  },
});
```

  - [app/src/core/middleware/requestValidator.ts](app/src/core/middleware/requestValidator.ts) — Joi-powered validation for body, path, query.

```typescript
export function requestValidator(schemas?: ValidatorSchemas) {
  return {
    before: async ({ event }) => {
      const { value, error } = schemas?.body?.validate(event.body, { abortEarly: false }) ?? {};
      if (error) throw new BadRequestException(`Invalid request body: ${error.message}`);
      if (value) event.body = value;
    },
  };
}
```

  - [app/src/core/middleware/responseHandler.ts](app/src/core/middleware/responseHandler.ts) — wraps successful responses and maps exceptions to status codes.

```typescript
const responseHandler = () => ({
  after: ({ response, event }) => {
    if (response?.body && typeof response.body === 'object') {
      response.body = JSON.stringify({ body: response.body });
      response.statusCode ||= 200;
      response.headers = event.headers;
    }
  },
  onError: (request) => {
    const statusCode = request.error instanceof NotFoundException ? 404 : 500;
    request.response = { statusCode, body: JSON.stringify({ data: request.error?.message }) };
  },
});
```

- Utils:
  - [app/src/core/utils/Environment.ts](app/src/core/utils/Environment.ts) — central env defaults (region, stage, DB settings, powertools config).

```typescript
export default class Environment {
  static readonly AWS_REGION = process.env.AWS_REGION || 'us-east-1';
  static readonly DB_HOST = process.env.DB_HOST || 'postgres_dnd-core_db';
  // Local stage disables TLS verification
  static { if (Environment.STAGE === 'local') process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; }
}
```

  - [app/src/core/utils/ILogger.ts](app/src/core/utils/ILogger.ts) — logging contract for adapters.

```typescript
export default interface ILogger {
  info(message: string, obj?: Record<string, unknown>): void;
  debug(message: string, obj?: Record<string, unknown>): void;
  error(message: string, obj?: Record<string, unknown>): void;
  warn(message: string, obj?: Record<string, unknown>): void;
  addContext(context: Record<string, unknown>): void;
}
```

  - [app/src/core/utils/JwtDecoder.ts](app/src/core/utils/JwtDecoder.ts) — minimal bearer decoder (no signature validation).

```typescript
export function decodeBearerToken(authorizationHeader?: string): DecodedJwt {
  const [, token] = (authorizationHeader ?? '').split(' ');
  const claims = JSON.parse(base64UrlDecode(token.split('.')[1]));
  if (typeof claims.exp === 'number' && Math.floor(Date.now() / 1000) >= claims.exp) throw new Error('JWT has expired');
  return claims;
}
```

  - [app/src/core/utils/Logger.ts](app/src/core/utils/Logger.ts) — AWS Powertools logger adapter implementing `ILogger`.

```typescript
@injectable()
export default class PowertoolsLoggerAdapter implements ILogger {
  private readonly logger = new PowertoolsLogger({ serviceName: Environment.POWERTOOLS_SERVICE_NAME });
  info(message: string, obj?: Record<string, unknown>) { obj ? this.logger.info(message, JSON.stringify(obj)) : this.logger.info(message); }
  // debug, error, warn mirror info; addContext appends persistent keys
}
```

  - [app/src/core/utils/MetricsService.ts](app/src/core/utils/MetricsService.ts) — Powertools metrics wrapper.

```typescript
@injectable()
export default class MetricsService {
  private _metrics = new Metrics({ namespace: Environment.PROJECT_NAME, serviceName: Environment.POWERTOOLS_SERVICE_NAME });
  get metrics(): Metrics { return this._metrics; }
}
```

  - [app/src/core/utils/TracerService.ts](app/src/core/utils/TracerService.ts) — Powertools tracer wrapper.

```typescript
@injectable()
export default class TracerService { private _tracer = new Tracer({ serviceName: Environment.POWERTOOLS_SERVICE_NAME }); get tracer() { return this._tracer; } }
```

- Domain:
  - [app/src/core/domain/entities/BaseEntity.ts](app/src/core/domain/entities/BaseEntity.ts) — base contract for entities to expose `toDto()`.
  - Exceptions: [BadRequestException.ts](app/src/core/domain/exceptions/BadRequestException.ts), [ForbiddenException.ts](app/src/core/domain/exceptions/ForbiddenException.ts), [NotFoundException.ts](app/src/core/domain/exceptions/NotFoundException.ts), [UnauthorizerException.ts](app/src/core/domain/exceptions/UnauthorizerException.ts), [Exception.ts](app/src/core/domain/exceptions/Exception.ts) — thin error subclasses for HTTP mapping.

- Infrastructure / database:
  - [app/src/core/infrastructure/database/postgres-drizzle.config.ts](app/src/core/infrastructure/database/postgres-drizzle.config.ts) — singleton Drizzle client using env-driven PG pool.

```typescript
const pool = new Pool({ user: Environment.DB_USER, host: Environment.DB_HOST, database: Environment.DB_NAME, password: Environment.DB_PASSWORD, port: parseInt(Environment.DB_PORT, 10) });
export const db = drizzle(pool, { schema });
```

  - [app/src/core/infrastructure/database/schema.ts](app/src/core/infrastructure/database/schema.ts) — Drizzle schema for users, sessions, quests, races, abilities, skills, items, spells, characters, and relations.

```typescript
export const abilities = arcaneCodex.table('abilities', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull(),
  name: text('name').notNull(),
});
```

  - [app/src/core/infrastructure/database/seed.ts](app/src/core/infrastructure/database/seed.ts) — deterministic seed data for races, classes, abilities, skills, items, spells, characters using Drizzle.
  - [app/src/core/infrastructure/database/er_dnd.md](app/src/core/infrastructure/database/er_dnd.md) — ERD notes/diagram reference.

- Interface:
  - [app/src/core/interface/ParsedAPIGatewayProxyEventV2.ts](app/src/core/interface/ParsedAPIGatewayProxyEventV2.ts) — typed APIGW event that replaces `body` with a parsed shape.

```typescript
export default interface ParsedAPIGatewayProxyEventV2<T = any> extends Omit<APIGatewayProxyEventV2, 'body'> {
  body: T;
}
```

## Module example: abilities (`app/src/modules/abilities`)

Use this as the pattern for new domains: config wires DI, domain holds entities/contracts, infrastructure adapts to tech, interface hosts controllers/handlers.

- Config:
  - [app/src/modules/abilities/config/types.ts](app/src/modules/abilities/config/types.ts) — merges core symbols with module-specific ones.

```typescript
export const types = { ...commonTypes, AbilitiesRepository: Symbol.for('AbilitiesRepository'), GetAbilitiesController: Symbol.for('GetAbilitiesController') };
```

  - [app/src/modules/abilities/config/container.ts](app/src/modules/abilities/config/container.ts) — Inversify bindings for logger, metrics, tracer, repository, controller.

```typescript
container.bind<AbilitiesRepository>(types.AbilitiesRepository).to(DrizzleAbilitiesRepository);
container.bind<GetAbilitiesController>(types.GetAbilitiesController).to(GetAbilitiesController);
```

- Domain:
  - DTO: [app/src/modules/abilities/domain/dtos/AbilityDto.ts](app/src/modules/abilities/domain/dtos/AbilityDto.ts)

```typescript
export default interface AbilityDto { id: string; code: string; name: string; }
```

  - Entity: [app/src/modules/abilities/domain/entities/Ability.ts](app/src/modules/abilities/domain/entities/Ability.ts) — validates constructor args, exposes `toDto()`.

```typescript
export default class Ability {
  constructor(private readonly _id: string, private readonly _code: string, private readonly _name: string) { this.validate(); }
  private validate() { if (!this._id || !this._code || !this._name) throw new Error('Invalid ability'); }
  toDto(): AbilityDto { return { id: this._id, code: this._code, name: this._name }; }
}
```

  - Repository contract: [app/src/modules/abilities/domain/repositories/AbilitiesRepository.ts](app/src/modules/abilities/domain/repositories/AbilitiesRepository.ts)

```typescript
export default interface AbilitiesRepository { listAll(): Promise<Array<Ability>>; }
```

- Infrastructure:
  - [app/src/modules/abilities/infrastructure/repositories/DrizzleAbilitiesRepository.ts](app/src/modules/abilities/infrastructure/repositories/DrizzleAbilitiesRepository.ts) — Drizzle-backed repository with logging.

```typescript
@injectable()
export default class DrizzleAbilitiesRepository implements AbilitiesRepository {
  constructor(@inject(types.Logger) private readonly logger: ILogger) {}
  async listAll(): Promise<Array<Ability>> {
    const results = await db.select().from(abilitiesTable).execute();
    return results.map((row) => new Ability(row.id, row.code, row.name));
  }
}
```

- Interface (HTTP):
  - Controller: [app/src/modules/abilities/interface/controllers/GetAbilitiesController.ts](app/src/modules/abilities/interface/controllers/GetAbilitiesController.ts)

```typescript
@injectable()
export default class GetAbilitiesController {
  constructor(@inject(types.Logger) private readonly logger: Logger, @inject(types.AbilitiesRepository) private readonly abilitiesRepository: AbilitiesRepository) {}
  async execute(): Promise<APIGatewayProxyResultV2<Array<AbilityDto>>> {
    this.logger.info('Getting all abilities');
    const abilities = await this.abilitiesRepository.listAll();
    return { statusCode: 200, body: JSON.stringify(abilities.map((ability) => ability.toDto())) };
  }
}
```

  - Handler + middleware: [app/src/modules/abilities/interface/handlers/getAbilitiesHandler.ts](app/src/modules/abilities/interface/handlers/getAbilitiesHandler.ts)

```typescript
export const handler = middy(async (event, context) => {
  logger.addContext({ requestId: context.awsRequestId });
  const controller = container.get<GetAbilitiesController>(types.GetAbilitiesController);
  return controller.execute();
})
  .use(requestValidator(inputGetAbilitySchema))
  .use(requestHandler(metrics))
  .use(logMetrics(metrics, { captureColdStartMetric: true, throwOnEmptyMetrics: false }))
  .use(captureLambdaHandler(tracer))
  .use(responseHandler());
```

  - Input schema: [app/src/modules/abilities/interface/handlers/inputGetAbilitySchema.ts](app/src/modules/abilities/interface/handlers/inputGetAbilitySchema.ts)

```typescript
export const inputGetAbilitySchema: ValidatorSchemas = {
  pathParameters: Joi.object({ abilityId: Joi.string().uuid().optional() }).optional(),
};
```

Use this layout as the template: duplicate the abilities module, rename symbols, update repository/handler wiring, and plug new tables/entities into the Drizzle schema as needed.

import { Container } from 'inversify';
import types from './types';
import { getRuntimeServices } from '../../../core/application/runtimeServices';
import { TenantService } from '../infrastructure/tenantService';
import CreateTenantController from '../interface/controllers/CreateTenantController';
import CreateTenantCommandHandler from '../application/handlers/CreateTenantCommandHandler';
import InviteTenantAdminController from '../interface/controllers/InviteTenantAdminController';
import InviteTenantAdminCommandHandler from '../application/handlers/InviteTenantAdminCommandHandler';
import ILogger from '../../../core/utils/ILogger';
import MetricsService from '../../../core/utils/MetricsService';
import TracerService from '../../../core/utils/TracerService';

const container = new Container();
const runtimeServices = getRuntimeServices();

container.bind<ILogger>(types.Logger).toConstantValue(runtimeServices.logger);
container.bind<MetricsService>(types.MetricsService).toConstantValue(runtimeServices.metricsService);
container.bind<TracerService>(types.TracerService).toConstantValue(runtimeServices.tracerService);
container.bind<TenantService>(types.TenantService).toConstantValue(runtimeServices.tenantService);
container.bind(types.CreateTenantController).to(CreateTenantController);
container.bind(types.CreateTenantCommandHandler).to(CreateTenantCommandHandler);
container.bind(types.InviteTenantAdminController).to(InviteTenantAdminController);
container.bind(types.InviteTenantAdminCommandHandler).to(InviteTenantAdminCommandHandler);

export default container;

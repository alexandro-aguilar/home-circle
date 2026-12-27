import { commonTypes } from '../../../core/config/commonTypes';

const types = {
  ...commonTypes,
  CreateTenantController: Symbol.for('CreateTenantController'),
  CreateTenantCommandHandler: Symbol.for('CreateTenantCommandHandler'),
  InviteTenantAdminController: Symbol.for('InviteTenantAdminController'),
  InviteTenantAdminCommandHandler: Symbol.for('InviteTenantAdminCommandHandler'),
  TenantService: Symbol.for('TenantService'),
};

export default types;

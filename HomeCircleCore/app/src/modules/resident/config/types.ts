import { commonTypes } from '../../../core/config/commonTypes';

const types = {
  ...commonTypes,
  ResidentService: Symbol.for('ResidentService'),
  UpdateMembershipController: Symbol.for('UpdateMembershipController'),
  InviteResidentController: Symbol.for('InviteResidentController'),
  CreateMembershipController: Symbol.for('CreateMembershipController'),
};

export default types;

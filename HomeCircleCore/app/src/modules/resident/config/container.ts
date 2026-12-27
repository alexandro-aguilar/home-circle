import { Container } from 'inversify';
import { ResidentService } from '../infrastructure/ResidentService';
import types from './types';
import CreateMembershipController from '../interface/controllers/CreateMembershipController';
import InviteResidentController from '../interface/controllers/InviteResidentController';
import UpdateMembershipController from '../interface/controllers/UpdateMembershipController';

const container = new Container();

container.bind(types.ResidentService).to(ResidentService);
container.bind(types.UpdateMembershipController).to(UpdateMembershipController);
container.bind(types.InviteResidentController).to(InviteResidentController);
container.bind(types.CreateMembershipController).to(CreateMembershipController);

export default container;

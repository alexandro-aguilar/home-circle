import Joi from '@hapi/joi';
import { ValidatorSchemas } from '../../../../core/middleware/requestValidator';

const isoDate = Joi.string().trim().isoDate();
const entityStatus = Joi.string().trim().valid('active', 'inactive', 'invited', 'disabled');

export const inviteResidentSchema: ValidatorSchemas = {
  body: Joi.object({
    email: Joi.string().trim().email().required(),
    displayName: Joi.string().trim().max(120).optional(),
  }),
};

export const createMembershipSchema: ValidatorSchemas = {
  body: Joi.object({
    userId: Joi.string().trim().required(),
    unitId: Joi.string().trim().required(),
    role: Joi.string().trim().required(),
    startsAt: isoDate.optional(),
    endsAt: isoDate.optional(),
  }),
};

export const updateMembershipSchema: ValidatorSchemas = {
  body: Joi.object({
    status: entityStatus.optional(),
    endsAt: isoDate.allow(null).optional(),
  }),
  pathParameters: Joi.object({
    membershipId: Joi.string().trim().required(),
  }),
};

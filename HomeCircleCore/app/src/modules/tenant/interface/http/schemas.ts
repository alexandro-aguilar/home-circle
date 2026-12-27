import Joi from '@hapi/joi';
import { ValidatorSchemas } from '../../../../core/middleware/requestValidator';

export const createTenantSchema: ValidatorSchemas = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(120).required(),
    slug: Joi.string().trim().min(3).max(64).optional(),
    settings: Joi.object().optional(),
    admin: Joi.object({
      email: Joi.string().trim().email().required(),
      displayName: Joi.string().trim().max(120).optional(),
    }).required(),
  }),
};

export const inviteTenantAdminSchema: ValidatorSchemas = {
  body: Joi.object({
    email: Joi.string().trim().email().required(),
    displayName: Joi.string().trim().max(120).optional(),
  }),
  pathParameters: Joi.object({
    tenantId: Joi.string().trim().required(),
  }),
};

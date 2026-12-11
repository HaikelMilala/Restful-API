import Joi from 'joi';
import { dateString, paginationQuery } from './common.validator.js';

export const listSecurityLogsSchema = {
  query: Joi.object({
    ...paginationQuery,
    event_type: Joi.string().trim().uppercase().max(50),
    user_id: Joi.number().integer().positive(),
    ip_address: Joi.string().trim().max(45),
    from: dateString(),
    to: dateString(),
  }),
};

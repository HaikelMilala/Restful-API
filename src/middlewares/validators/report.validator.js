import Joi from 'joi';
import { dateString } from './common.validator.js';

export const revenueSchema = {
  query: Joi.object({
    from: dateString(),
    to: dateString(),
    group_by: Joi.string().valid('day', 'month').default('day'),
  }),
};

export const topVehiclesSchema = {
  query: Joi.object({
    from: dateString(),
    to: dateString(),
    limit: Joi.number().integer().min(1).max(20).default(5),
  }),
};

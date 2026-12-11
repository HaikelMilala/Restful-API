import Joi from 'joi';
import { idParam, paginationQuery, sortQuery } from './common.validator.js';

export const createPaymentSchema = {
  body: Joi.object({
    rental_id: Joi.number().integer().positive().required(),
    method: Joi.string().valid('cash', 'transfer', 'ewallet').required(),
    amount: Joi.number().positive().precision(2).required(),
  }),
};

export const listPaymentsSchema = {
  query: Joi.object({
    ...paginationQuery,
    rental_id: Joi.number().integer().positive(),
    status: Joi.string().valid('unpaid', 'paid', 'refunded'),
    sort: sortQuery(),
  }),
};

export const paymentIdSchema = { params: idParam };

export const updatePaymentSchema = {
  params: idParam,
  body: Joi.object({ status: Joi.string().valid('refunded').required() }),
};

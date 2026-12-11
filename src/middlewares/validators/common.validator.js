import Joi from 'joi';
import { isValidDateString } from '../../utils/date.js';

export const idParam = Joi.object({ id: Joi.number().integer().positive().required() });

export const paginationQuery = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
};

/** Tanggal YYYY-MM-DD yang benar-benar valid (2026-02-31 ditolak). */
export const dateString = () =>
  Joi.string()
    .custom((value, helpers) => (isValidDateString(value) ? value : helpers.error('any.invalid')))
    .messages({ 'any.invalid': '{{#label}} harus berformat YYYY-MM-DD dan berupa tanggal yang valid' });

export const sortQuery = () => Joi.string().pattern(/^[a-z_]+(:(asc|desc))?$/i);

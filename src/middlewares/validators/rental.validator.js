import Joi from 'joi';
import { dateString, idParam, paginationQuery, sortQuery } from './common.validator.js';

export const availabilitySchema = {
  query: Joi.object({
    vehicle_id: Joi.number().integer().positive().required(),
    start_date: dateString().required(),
    end_date: dateString().required(),
  }),
};

// Perhatikan: TIDAK ada total_price / status / user_id di sini. Semua itu dihitung/diambil di server.
export const createRentalSchema = {
  body: Joi.object({
    vehicle_id: Joi.number().integer().positive().required(),
    start_date: dateString().required(),
    end_date: dateString().required(),
  }),
};

export const listRentalsSchema = {
  query: Joi.object({
    ...paginationQuery,
    status: Joi.string().valid('pending', 'active', 'returned', 'cancelled'),
    vehicle_id: Joi.number().integer().positive(),
    user_id: Joi.number().integer().positive(), // hanya berpengaruh untuk admin
    sort: sortQuery(),
  }),
};

export const rentalIdSchema = { params: idParam };

export const changeStatusSchema = {
  params: idParam,
  body: Joi.object({
    status: Joi.string().valid('active', 'cancelled', 'returned').required(),
  }),
};

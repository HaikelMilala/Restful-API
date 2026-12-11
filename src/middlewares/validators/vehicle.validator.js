import Joi from 'joi';
import { idParam, paginationQuery, sortQuery } from './common.validator.js';

const currentYear = new Date().getFullYear();

const categoryName = () => Joi.string().trim().min(2).max(50);

const plateNumber = () =>
  Joi.string()
    .trim()
    .uppercase()
    .replace(/\s+/g, ' ')
    .pattern(/^[A-Z]{1,2} ?\d{1,4} ?[A-Z]{0,3}$/)
    .messages({ 'string.pattern.base': '{{#label}} tidak valid (contoh: BK 1234 AB)' });

export const categoryIdSchema = { params: idParam };

export const createCategorySchema = {
  body: Joi.object({ name: categoryName().required() }),
};

export const updateCategorySchema = {
  params: idParam,
  body: Joi.object({ name: categoryName().required() }),
};

export const vehicleIdSchema = { params: idParam };

export const listVehiclesSchema = {
  query: Joi.object({
    ...paginationQuery,
    category: Joi.string().trim().max(50), // nama kategori, mis. ?category=mobil
    category_id: Joi.number().integer().positive(),
    status: Joi.string().valid('available', 'rented', 'maintenance'),
    brand: Joi.string().trim().max(50),
    q: Joi.string().trim().max(100),
    min_price: Joi.number().min(0),
    max_price: Joi.number().min(0),
    sort: sortQuery(),
  }),
};

export const createVehicleSchema = {
  body: Joi.object({
    category_id: Joi.number().integer().positive().required(),
    brand: Joi.string().trim().min(2).max(50).required(),
    model: Joi.string().trim().min(1).max(50).required(),
    plate_number: plateNumber().required(),
    year: Joi.number().integer().min(1980).max(currentYear + 1).required(),
    price_per_day: Joi.number().positive().max(100_000_000).precision(2).required(),
    // 'rented' diatur otomatis oleh alur penyewaan, tidak boleh diisi manual lewat API.
    status: Joi.string().valid('available', 'maintenance').default('available'),
  }),
};

export const updateVehicleSchema = {
  params: idParam,
  body: Joi.object({
    category_id: Joi.number().integer().positive(),
    brand: Joi.string().trim().min(2).max(50),
    model: Joi.string().trim().min(1).max(50),
    plate_number: plateNumber(),
    year: Joi.number().integer().min(1980).max(currentYear + 1),
    price_per_day: Joi.number().positive().max(100_000_000).precision(2),
    status: Joi.string().valid('available', 'maintenance'),
  }).min(1),
};

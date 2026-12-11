import Joi from 'joi';
import { emailField, passwordField } from './auth.validator.js';
import { idParam, paginationQuery, sortQuery } from './common.validator.js';

export const updateMeSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    email: emailField(),
  }).min(1),
};

export const changePasswordSchema = {
  body: Joi.object({
    current_password: Joi.string().max(72).required(),
    new_password: passwordField().required(),
  }),
};

export const listUsersSchema = {
  query: Joi.object({
    ...paginationQuery,
    role: Joi.string().valid('admin', 'customer'),
    q: Joi.string().trim().max(100),
    sort: sortQuery(),
  }),
};

export const userIdSchema = { params: idParam };

export const createUserSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: emailField().required(),
    password: passwordField().required(),
    role: Joi.string().valid('admin', 'customer').default('customer'),
  }),
};

export const updateUserSchema = {
  params: idParam,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    email: emailField(),
    password: passwordField(),
    role: Joi.string().valid('admin', 'customer'),
  }).min(1),
};

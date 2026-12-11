import Joi from 'joi';

export const emailField = () =>
  Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(255);

// bcrypt hanya memproses 72 byte pertama password -> batasi max 72 supaya tidak menyesatkan.
export const passwordField = () =>
  Joi.string()
    .min(8)
    .max(72)
    .pattern(/[a-z]/)
    .pattern(/[A-Z]/)
    .pattern(/\d/)
    .messages({ 'string.pattern.base': '{{#label}} harus mengandung huruf besar, huruf kecil, dan angka' });

export const registerSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: emailField().required(),
    password: passwordField().required(),
  }),
};

export const loginSchema = {
  body: Joi.object({
    email: emailField().required(),
    // Saat login, aturan kompleksitas tidak dicek ulang (cukup wajib diisi).
    password: Joi.string().max(72).required(),
  }),
};

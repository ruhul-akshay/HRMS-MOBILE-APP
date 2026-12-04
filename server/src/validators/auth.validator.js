import Joi from 'joi';

export const loginSchema = Joi.object({
  email: Joi.string().allow('', null),
  username: Joi.string().allow('', null),
  password: Joi.string().required()
}).or('email', 'username');

export const registerSchema = Joi.object({
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  phone: Joi.string(),
  role: Joi.string().valid('admin', 'hr', 'employee'),
  department: Joi.string(),
  designation: Joi.string()
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required()
});


import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number()
    .port()
    .default(3000),

  DATABASE_URL: Joi.string()
    .uri({
      scheme: ['postgresql', 'postgres'],
    })
    .required(),

  JWT_SECRET: Joi.string()
    .hex()
    .length(64)
    .required(),

  JWT_ACCESS_TOKEN_TTL: Joi.number()
    .integer()
    .min(60)
    .max(3600)
    .default(900),

  JWT_ISSUER: Joi.string()
    .min(1)
    .default('stamply-api'),

  JWT_AUDIENCE: Joi.string()
    .min(1)
    .default('stamply-web'),
});

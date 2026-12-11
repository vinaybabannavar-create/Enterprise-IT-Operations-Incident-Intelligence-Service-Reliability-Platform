const { z } = require('zod');
const { USER_ROLES } = require('../models/User');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createUserSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(8).max(128),
    role: z.enum(USER_ROLES).default('viewer'),
    teamId: z.string().regex(objectIdRegex, 'Invalid teamId').nullable().optional()
  })
};

const updateUserSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid user id')
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      role: z.enum(USER_ROLES).optional(),
      teamId: z.string().regex(objectIdRegex, 'Invalid teamId').nullable().optional(),
      isActive: z.boolean().optional()
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided'
    })
};

module.exports = { createUserSchema, updateUserSchema };

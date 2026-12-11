const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createTeamSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Team name must be at least 2 characters').max(80),
    description: z.string().trim().max(300).optional().default(''),
    leadUserId: z.string().regex(objectIdRegex, 'Valid leadUserId is required')
  })
};

const updateTeamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid team id')
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      description: z.string().trim().max(300).optional(),
      leadUserId: z.string().regex(objectIdRegex, 'Valid leadUserId is required').optional()
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided'
    })
};

const teamIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid team id')
  })
};

module.exports = {
  createTeamSchema,
  updateTeamSchema,
  teamIdParamSchema
};

const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createServiceSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(100),
    description: z.string().trim().max(500).optional().default(''),
    ownerTeamId: z.string().regex(objectIdRegex, 'Valid ownerTeamId is required'),
    healthUrl: z.string().trim().min(1, 'healthUrl is required'),
    dependsOn: z.array(z.string().regex(objectIdRegex, 'Invalid service id in dependsOn')).optional().default([]),
    monitoringEnabled: z.boolean().optional().default(true)
  })
};

const updateServiceSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid service id')
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      description: z.string().trim().max(500).optional(),
      ownerTeamId: z.string().regex(objectIdRegex, 'Valid ownerTeamId is required').optional(),
      healthUrl: z.string().trim().min(1).optional(),
      dependsOn: z.array(z.string().regex(objectIdRegex, 'Invalid service id in dependsOn')).optional(),
      monitoringEnabled: z.boolean().optional()
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided'
    })
};

const serviceIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid service id')
  })
};

module.exports = {
  createServiceSchema,
  updateServiceSchema,
  serviceIdParamSchema
};

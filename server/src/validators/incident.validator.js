const { z } = require('zod');
const { INCIDENT_SEVERITIES, INCIDENT_STATUSES, INCIDENT_SOURCES } = require('../models/Incident');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const incidentIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid incident id')
  })
};

const listIncidentsSchema = {
  query: z.object({
    status: z.enum(INCIDENT_STATUSES).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    serviceId: z.string().regex(objectIdRegex, 'Invalid serviceId').optional(),
    source: z.enum(INCIDENT_SOURCES).optional(),
    search: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
  })
};

const createIncidentSchema = {
  body: z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
    description: z.string().trim().max(2000).optional().default(''),
    severity: z.enum(INCIDENT_SEVERITIES),
    serviceId: z.string().regex(objectIdRegex, 'Valid serviceId is required'),
    assigneeId: z.string().regex(objectIdRegex, 'Invalid assigneeId').nullable().optional()
  })
};

const transitionIncidentSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid incident id')
  }),
  body: z.object({
    status: z.enum(INCIDENT_STATUSES),
    version: z.number().int().min(1, 'Valid incident version is required'),
    rootCause: z.string().trim().max(2000).optional(),
    fixNotes: z.string().trim().max(2000).optional(),
    comment: z.string().trim().max(1000).optional()
  })
};

const assignIncidentSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid incident id')
  }),
  body: z.object({
    assigneeId: z.string().regex(objectIdRegex, 'Invalid assigneeId').nullable(),
    version: z.number().int().min(1, 'Valid incident version is required')
  })
};

const addCommentSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid incident id')
  }),
  body: z.object({
    message: z.string().trim().min(1, 'Comment message is required').max(1000)
  })
};

module.exports = {
  incidentIdParamSchema,
  listIncidentsSchema,
  createIncidentSchema,
  transitionIncidentSchema,
  assignIncidentSchema,
  addCommentSchema
};

const asyncHandler = require('../utils/asyncHandler');
const incidentService = require('../services/incident.service');

const listIncidents = asyncHandler(async (req, res) => {
  const incidents = await incidentService.listIncidents(req.query);
  res.status(200).json({ incidents });
});

const getIncidentById = asyncHandler(async (req, res) => {
  const data = await incidentService.getIncidentById(req.params.id);
  res.status(200).json(data);
});

const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident({
    ...req.body,
    source: 'manual',
    createdById: req.user._id.toString()
  });
  res.status(201).json({ incident });
});

const transitionIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.transitionIncident(
    req.params.id,
    req.body,
    req.user._id.toString()
  );
  res.status(200).json({ incident });
});

const assignIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.assignIncident(
    req.params.id,
    req.body,
    req.user._id.toString()
  );
  res.status(200).json({ incident });
});

const addComment = asyncHandler(async (req, res) => {
  const event = await incidentService.addComment(
    req.params.id,
    req.body,
    req.user._id.toString()
  );
  res.status(201).json({ event });
});

/**
 * TODO(code0): Implement Similar Past Incidents API
 * Contract:
 * 1. Add a MongoDB text index in Incident.js on { title: 'text', description: 'text', rootCause: 'text' }.
 * 2. Load the target incident by req.params.id (return 404 if not found).
 * 3. Query resolved/closed incidents matching `$text: { $search: target.title }` (excluding target._id),
 *    projecting `textScore` and returning top 5 `{ id, incidentNumber, title, severity, status, rootCause, resolvedAt }`.
 * 4. Return 200 `{ similarIncidents }`.
 */
const getSimilarIncidents = asyncHandler(async (_req, res) => {
  res.status(501).json({
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Similar past incidents search is reserved for Code0 implementation',
      details: {
        todo: 'Add text index on Incident and query top 5 similar resolved/closed incidents'
      }
    }
  });
});

module.exports = {
  listIncidents,
  getIncidentById,
  createIncident,
  transitionIncident,
  assignIncident,
  addComment,
  getSimilarIncidents
};

const asyncHandler = require('../utils/asyncHandler');
const incidentService = require('../services/incident.service');

const listIncidents = asyncHandler(async (req, res) => {
  const result = await incidentService.listIncidents(req.query);
  res.status(200).json(result);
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

const getSimilarIncidents = asyncHandler(async (req, res) => {
  const similarIncidents = await incidentService.getSimilarIncidents(req.params.id);
  res.status(200).json({ similarIncidents });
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

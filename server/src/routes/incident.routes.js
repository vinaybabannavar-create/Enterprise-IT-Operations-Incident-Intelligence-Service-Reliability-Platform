const express = require('express');
const incidentController = require('../controllers/incident.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const {
  incidentIdParamSchema,
  listIncidentsSchema,
  createIncidentSchema,
  transitionIncidentSchema,
  assignIncidentSchema,
  addCommentSchema
} = require('../validators/incident.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate(listIncidentsSchema), incidentController.listIncidents);
router.get('/:id', validate(incidentIdParamSchema), incidentController.getIncidentById);
router.get('/:id/similar', validate(incidentIdParamSchema), incidentController.getSimilarIncidents);

router.post(
  '/',
  authorize('admin', 'engineer'),
  validate(createIncidentSchema),
  incidentController.createIncident
);
router.patch(
  '/:id/transition',
  authorize('admin', 'engineer'),
  validate(transitionIncidentSchema),
  incidentController.transitionIncident
);
router.patch(
  '/:id/assign',
  authorize('admin', 'engineer'),
  validate(assignIncidentSchema),
  incidentController.assignIncident
);
router.post(
  '/:id/comments',
  authorize('admin', 'engineer'),
  validate(addCommentSchema),
  incidentController.addComment
);

module.exports = router;

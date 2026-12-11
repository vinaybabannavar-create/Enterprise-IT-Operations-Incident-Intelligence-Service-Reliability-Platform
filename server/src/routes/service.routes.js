const express = require('express');
const serviceController = require('../controllers/service.controller');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const {
  createServiceSchema,
  updateServiceSchema,
  serviceIdParamSchema
} = require('../validators/service.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', serviceController.listServices);
router.get('/:id', validate(serviceIdParamSchema), serviceController.getServiceById);
router.post('/', authorize('admin'), validate(createServiceSchema), serviceController.createService);
router.patch('/:id', authorize('admin'), validate(updateServiceSchema), serviceController.updateService);
router.delete('/:id', authorize('admin'), validate(serviceIdParamSchema), serviceController.deleteService);

module.exports = router;

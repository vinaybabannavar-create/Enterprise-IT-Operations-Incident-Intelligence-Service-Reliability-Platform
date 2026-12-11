const asyncHandler = require('../utils/asyncHandler');
const serviceService = require('../services/service.service');

const listServices = asyncHandler(async (_req, res) => {
  const services = await serviceService.listServices();
  res.status(200).json({ services });
});

const getServiceById = asyncHandler(async (req, res) => {
  const data = await serviceService.getServiceById(req.params.id);
  res.status(200).json(data);
});

const createService = asyncHandler(async (req, res) => {
  const service = await serviceService.createService(req.body);
  res.status(201).json({ service });
});

const updateService = asyncHandler(async (req, res) => {
  const service = await serviceService.updateService(req.params.id, req.body);
  res.status(200).json({ service });
});

const deleteService = asyncHandler(async (req, res) => {
  await serviceService.deleteService(req.params.id);
  res.status(204).send();
});

module.exports = {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService
};

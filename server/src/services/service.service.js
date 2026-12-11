const Service = require('../models/Service');
const Team = require('../models/Team');
const HealthCheck = require('../models/HealthCheck');
const AppError = require('../utils/AppError');
const { validateHealthUrl } = require('../utils/ssrf');

/**
 * Converts a service name into a URL-safe lowercase slug.
 * @param {string} name
 * @returns {string}
 */
function toSlug(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!slug) {
    throw new AppError(400, 'INVALID_SERVICE_NAME', 'Service name must contain alphanumeric characters');
  }
  return slug;
}

/**
 * Validates that all dependency IDs exist, contain no self-reference,
 * and introduce no directed cycles in the service dependency graph.
 *
 * @param {string|null} serviceId Null when creating a new service
 * @param {string[]} dependsOnIds
 * @returns {Promise<string[]>} Deduplicated list of validated dependency IDs
 */
async function validateDependencies(serviceId, dependsOnIds = []) {
  const uniqueIds = [...new Set(dependsOnIds.map(String))];
  if (uniqueIds.length === 0) {
    return [];
  }

  if (serviceId && uniqueIds.includes(String(serviceId))) {
    throw new AppError(400, 'SELF_DEPENDENCY', 'A service cannot depend on itself');
  }

  const existingDeps = await Service.find({ _id: { $in: uniqueIds } }).select('_id');
  if (existingDeps.length !== uniqueIds.length) {
    throw new AppError(
      400,
      'DEPENDENCY_NOT_FOUND',
      'One or more referenced dependency services do not exist'
    );
  }

  // If updating an existing service, walk forward from each proposed dependency
  // to make sure we can never reach `serviceId` again (cycle detection).
  if (serviceId) {
    const targetId = String(serviceId);
    const allServices = await Service.find().select('_id dependsOn').lean();
    const depsGraph = new Map();
    for (const svc of allServices) {
      depsGraph.set(
        svc._id.toString(),
        (svc.dependsOn || []).map((id) => id.toString())
      );
    }

    const visited = new Set();
    const queue = [...uniqueIds];

    while (queue.length > 0) {
      const current = queue.shift();
      if (current === targetId) {
        throw new AppError(
          400,
          'DEPENDENCY_CYCLE',
          'Adding this dependency would create a dependency cycle'
        );
      }
      if (visited.has(current)) continue;
      visited.add(current);

      const nextDeps = depsGraph.get(current) || [];
      for (const dep of nextDeps) {
        if (!visited.has(dep)) {
          queue.push(dep);
        }
      }
    }
  }

  return uniqueIds;
}

/**
 * Computes the blast radius for a given service: every direct (depth = 1)
 * and indirect (depth >= 2) service that depends on it.
 *
 * @param {string} rootServiceId
 * @returns {Promise<Array<{ id: string, name: string, slug: string, status: string, depth: number }>>}
 */
async function getBlastRadius(rootServiceId) {
  const rootId = String(rootServiceId);
  const allServices = await Service.find().select('_id name slug status dependsOn').lean();

  const dependentsMap = new Map();
  for (const svc of allServices) {
    for (const depId of svc.dependsOn || []) {
      const key = depId.toString();
      if (!dependentsMap.has(key)) {
        dependentsMap.set(key, []);
      }
      dependentsMap.get(key).push(svc);
    }
  }

  const visited = new Set([rootId]);
  const queue = [{ id: rootId, depth: 0 }];
  const affected = [];

  while (queue.length > 0) {
    const { id, depth } = queue.shift();
    const directDependents = dependentsMap.get(id) || [];

    for (const child of directDependents) {
      const childId = child._id.toString();
      if (visited.has(childId)) continue;
      visited.add(childId);

      const nextDepth = depth + 1;
      affected.push({
        id: childId,
        name: child.name,
        slug: child.slug,
        status: child.status,
        depth: nextDepth
      });

      queue.push({ id: childId, depth: nextDepth });
    }
  }

  affected.sort((a, b) => a.depth - b.depth || a.name.localeCompare(b.name));
  return affected;
}

/**
 * Lists all registered services with owner team and direct dependencies.
 * @returns {Promise<object[]>}
 */
async function listServices() {
  const services = await Service.find()
    .populate('ownerTeamId', 'name')
    .populate('dependsOn', 'name slug status')
    .sort({ name: 1 });
  return services.map((s) => s.toJSON());
}

/**
 * Fetches a single service, its blast radius, and its latest 20 health checks.
 * @param {string} serviceId
 * @returns {Promise<{ service: object, blastRadius: object[], recentChecks: object[] }>}
 */
async function getServiceById(serviceId) {
  const service = await Service.findById(serviceId)
    .populate('ownerTeamId', 'name leadUserId')
    .populate('dependsOn', 'name slug status');

  if (!service) {
    throw new AppError(404, 'SERVICE_NOT_FOUND', 'Service not found');
  }

  const [blastRadius, recentChecks] = await Promise.all([
    getBlastRadius(serviceId),
    HealthCheck.find({ serviceId }).sort({ checkedAt: -1 }).limit(20)
  ]);

  return {
    service: service.toJSON(),
    blastRadius,
    recentChecks: recentChecks.map((c) => c.toJSON())
  };
}

/**
 * Registers a new monitored service after validating team ownership, SSRF URL safety,
 * and dependency graph integrity.
 * @param {{ name: string, description?: string, ownerTeamId: string, healthUrl: string, dependsOn?: string[], monitoringEnabled?: boolean }} input
 * @param {{ allowPrivate?: boolean, dnsLookup?: Function }} [urlOptions]
 * @returns {Promise<object>}
 */
async function createService(input, urlOptions = {}) {
  const teamExists = await Team.exists({ _id: input.ownerTeamId });
  if (!teamExists) {
    throw new AppError(400, 'TEAM_NOT_FOUND', 'Owner team does not exist');
  }

  await validateHealthUrl(input.healthUrl, urlOptions);
  const validatedDeps = await validateDependencies(null, input.dependsOn || []);
  const slug = toSlug(input.name);

  const duplicate = await Service.findOne({ $or: [{ name: input.name }, { slug }] });
  if (duplicate) {
    throw new AppError(409, 'SERVICE_EXISTS', 'A service with this name or slug already exists');
  }

  const service = await Service.create({
    name: input.name,
    slug,
    description: input.description || '',
    ownerTeamId: input.ownerTeamId,
    healthUrl: input.healthUrl,
    dependsOn: validatedDeps,
    monitoringEnabled: input.monitoringEnabled !== undefined ? input.monitoringEnabled : true
  });

  await service.populate('ownerTeamId', 'name');
  await service.populate('dependsOn', 'name slug status');
  return service.toJSON();
}

/**
 * Updates an existing service, re-validating SSRF URL safety and dependency cycles.
 * @param {string} serviceId
 * @param {object} updates
 * @param {{ allowPrivate?: boolean, dnsLookup?: Function }} [urlOptions]
 * @returns {Promise<object>}
 */
async function updateService(serviceId, updates, urlOptions = {}) {
  const existing = await Service.findById(serviceId);
  if (!existing) {
    throw new AppError(404, 'SERVICE_NOT_FOUND', 'Service not found');
  }

  if (updates.ownerTeamId) {
    const teamExists = await Team.exists({ _id: updates.ownerTeamId });
    if (!teamExists) {
      throw new AppError(400, 'TEAM_NOT_FOUND', 'Owner team does not exist');
    }
  }

  if (updates.healthUrl) {
    await validateHealthUrl(updates.healthUrl, urlOptions);
  }

  const payload = { ...updates };

  if (updates.dependsOn !== undefined) {
    payload.dependsOn = await validateDependencies(serviceId, updates.dependsOn);
  }

  if (updates.name) {
    payload.slug = toSlug(updates.name);
  }

  const updated = await Service.findByIdAndUpdate(
    serviceId,
    { $set: payload },
    { new: true, runValidators: true }
  )
    .populate('ownerTeamId', 'name')
    .populate('dependsOn', 'name slug status');

  return updated.toJSON();
}

/**
 * Deletes a service if no other services depend on it, and cleans up its health checks.
 * @param {string} serviceId
 * @returns {Promise<void>}
 */
async function deleteService(serviceId) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError(404, 'SERVICE_NOT_FOUND', 'Service not found');
  }

  const dependents = await Service.find({ dependsOn: serviceId }).select('name');
  if (dependents.length > 0) {
    const names = dependents.map((d) => d.name).join(', ');
    throw new AppError(
      409,
      'SERVICE_HAS_DEPENDENTS',
      `Cannot delete service because other services depend on it: ${names}`
    );
  }

  await Service.deleteOne({ _id: serviceId });
  await HealthCheck.deleteMany({ serviceId });
}

module.exports = {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getBlastRadius,
  validateDependencies,
  toSlug
};

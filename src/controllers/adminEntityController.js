const Property = require('../models/Property');
const Project = require('../models/Project');
const Vendor = require('../models/Vendor');
const Builder = require('../models/Builder');

/**
 * Admin-scoped CRUD for the marketplace's core entities.
 *
 * The admin screens previously drove the *public* entity endpoints, which run
 * owner checks written for the owning user — so an admin acting on someone
 * else's record depended on each controller remembering its `|| admin` branch.
 * These routes sit behind the admin router's role guard and operate on the
 * models directly, so authority lives in one place.
 */
const REGISTRY = {
  properties: {
    model: Property,
    label: 'Property',
    search: ['title'],
    populate: 'owner',
  },
  projects: { model: Project, label: 'Project', search: ['name', 'title'] },
  vendors: { model: Vendor, label: 'Vendor', search: ['companyName'] },
  builders: { model: Builder, label: 'Builder', search: ['companyName', 'name'] },
};

const resolve = (type) => REGISTRY[String(type || '').toLowerCase()] || null;

const notFound = (res, what) =>
  res.status(404).json({ success: false, message: `${what} not found` });

const badType = (res, type) =>
  res.status(400).json({
    success: false,
    message: `Unknown entity type "${type}". Expected one of: ${Object.keys(REGISTRY).join(', ')}`,
  });

/** GET /admin/entities/:type — paginated list with optional ?q= search. */
exports.listEntities = async (req, res, next) => {
  try {
    const entity = resolve(req.params.type);
    if (!entity) return badType(res, req.params.type);

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
    const q = (req.query.q || '').trim();

    const filter = q
      ? {
          $or: entity.search.map((field) => ({
            [field]: { $regex: q, $options: 'i' },
          })),
        }
      : {};

    const [items, total] = await Promise.all([
      entity.model
        .find(filter)
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      entity.model.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: items.length,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

/** GET /admin/entities/:type/:id */
exports.getEntity = async (req, res, next) => {
  try {
    const entity = resolve(req.params.type);
    if (!entity) return badType(res, req.params.type);

    const doc = await entity.model.findById(req.params.id).lean();
    if (!doc) return notFound(res, entity.label);

    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

/** PUT /admin/entities/:type/:id — no ownership check; admin authority. */
exports.updateEntity = async (req, res, next) => {
  try {
    const entity = resolve(req.params.type);
    if (!entity) return badType(res, req.params.type);

    // Never let a client rewrite identity/ownership fields through this route.
    const payload = { ...req.body };
    delete payload._id;
    delete payload.owner;
    delete payload.user;
    delete payload.createdAt;

    const doc = await entity.model.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!doc) return notFound(res, entity.label);

    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

/** DELETE /admin/entities/:type/:id */
exports.deleteEntity = async (req, res, next) => {
  try {
    const entity = resolve(req.params.type);
    if (!entity) return badType(res, req.params.type);

    const doc = await entity.model.findByIdAndDelete(req.params.id);
    if (!doc) return notFound(res, entity.label);

    res.json({ success: true, message: `${entity.label} deleted`, data: { _id: doc._id } });
  } catch (err) {
    next(err);
  }
};

const Project = require('../models/Project');
const Builder = require('../models/Builder');
const APIFeatures = require('../utils/apiFeatures');
const { paginationResult, generateSlug } = require('../utils/helpers');

exports.getProjects = async (req, res, next) => {
  try {
    const query = { approvalStatus: 'approved' };
    if (req.query.city) query['address.city'] = new RegExp(req.query.city, 'i');
    if (req.query.locality) query['address.locality'] = new RegExp(req.query.locality, 'i');
    if (req.query.propertyType) query.propertyType = req.query.propertyType;
    if (req.query.status) query.status = req.query.status;
    if (req.query.minPrice || req.query.maxPrice) {
      if (req.query.minPrice) query['priceRange.min'] = { $gte: Number(req.query.minPrice) };
      if (req.query.maxPrice) query['priceRange.max'] = { $lte: Number(req.query.maxPrice) };
    }
    if (req.query.reraRegistered === 'true') query.reraNumber = { $exists: true, $ne: '' };

    const features = new APIFeatures(Project.find(query), req.query)
      .search(['name', 'description'])
      .sort()
      .paginate();

    const [projects, total] = await Promise.all([
      features.query.populate('builder', 'companyName logo rating'),
      Project.countDocuments(query),
    ]);

    res.json({ success: true, data: projects, pagination: paginationResult(total, features.page, features.limit) });
  } catch (err) {
    next(err);
  }
};

exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({ $or: [{ _id: req.params.id }, { slug: req.params.id }] })
      .populate('builder');
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    project.views += 1;
    await project.save();
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};


/**
 * The Builder profile belonging to the signed-in user.
 *
 * `Project.builder` references that profile, not the User, so both creation and
 * ownership checks have to resolve it. Returns null when the user has no
 * profile yet.
 */
async function resolveOwnBuilder(userId) {
  return Builder.findOne({ user: userId }).select('_id');
}

/**
 * True when the caller may mutate `project`. Admins always may; a builder only
 * may act on projects belonging to their own profile.
 *
 * Without this, the `authorize('builder','admin')` route guard let ANY builder
 * edit or delete ANY other builder's project — role was checked, ownership was not.
 */
async function canMutateProject(req, project) {
  if (req.user.role === 'admin') return true;
  const builder = await resolveOwnBuilder(req.user.id);
  return !!builder && String(project.builder) === String(builder._id);
}

exports.createProject = async (req, res, next) => {
  try {
    // `builder` is required on the model but the client can't know its own
    // Builder profile id — derive it. Admins may still target one explicitly.
    if (!req.body.builder || req.user.role !== 'admin') {
      const own = await resolveOwnBuilder(req.user.id);
      if (!own) {
        return res.status(400).json({
          success: false,
          message: 'Create your builder profile before adding a project.',
        });
      }
      req.body.builder = own._id;
    }

    req.body.slug = generateSlug(req.body.name) + '-' + Date.now();
    if (req.body.location && req.body.location.coordinates) {
      req.body.location = { type: 'Point', coordinates: req.body.location.coordinates };
    }
    const project = await Project.create(req.body);
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const existing = await Project.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Project not found' });

    if (!(await canMutateProject(req, existing))) {
      return res.status(403).json({ success: false, message: 'Not authorised to modify this project' });
    }

    delete req.body.builder; // ownership is not transferable through an edit

    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (!(await canMutateProject(req, project))) {
      return res.status(403).json({ success: false, message: 'Not authorised to delete this project' });
    }

    await project.deleteOne();
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
};

exports.requestSiteVisit = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    project.siteVisitRequests += 1;
    await project.save();
    res.json({ success: true, message: 'Site visit request submitted' });
  } catch (err) {
    next(err);
  }
};

exports.getProjectStats = async (req, res, next) => {
  try {
    const [totalProjects, cities, localities, types] = await Promise.all([
      Project.countDocuments({ approvalStatus: 'approved' }),
      Project.distinct('address.city', { approvalStatus: 'approved' }),
      Project.distinct('address.locality', { approvalStatus: 'approved' }),
      Project.aggregate([
        { $match: { approvalStatus: 'approved' } },
        { $group: { _id: '$propertyType', count: { $sum: 1 } } },
      ]),
    ]);
    res.json({ success: true, data: { totalProjects, totalCities: cities.length, totalLocalities: localities.length, cities, localities, projectsByType: types } });
  } catch (err) {
    next(err);
  }
};

exports.getComparableProjects = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const comparable = await Project.find({
      _id: { $ne: project._id },
      'address.city': project.address.city,
      propertyType: project.propertyType,
      approvalStatus: 'approved',
    })
      .limit(4)
      .populate('builder', 'companyName logo');

    res.json({ success: true, data: comparable });
  } catch (err) {
    next(err);
  }
};

/**
 * Projects owned by the signed-in builder.
 *
 * `Project.builder` references the Builder *profile*, not the User, so this
 * resolves the caller's profile first. A builder who hasn't created a profile
 * yet gets an empty list rather than a 404 — the dashboard renders its own
 * empty state.
 */
exports.getMyProjects = async (req, res, next) => {
  try {
    const builder = await Builder.findOne({ user: req.user.id }).select('_id');
    if (!builder) return res.json({ success: true, count: 0, data: [] });

    const projects = await Project.find({ builder: builder._id }).sort('-createdAt');
    res.json({ success: true, count: projects.length, data: projects });
  } catch (err) {
    next(err);
  }
};

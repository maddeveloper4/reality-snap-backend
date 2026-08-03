const Property = require('../models/Property');
const Project = require('../models/Project');
const {
  calculateInvestmentScore,
  generateGrowthPrediction,
  analyzeLegalRisks,
  generateStagingImage,
  getSmartRecommendations,
  generateProjectReport,
} = require('../services/aiService');

exports.getInvestmentScore = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.propertyId);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    if (property.aiScore?.lastCalculated && Date.now() - property.aiScore.lastCalculated < 7 * 24 * 60 * 60 * 1000) {
      return res.json({ success: true, data: property.aiScore, cached: true });
    }

    const score = await calculateInvestmentScore(property);
    property.aiScore = { ...score, lastCalculated: new Date() };
    await property.save();
    res.json({ success: true, data: property.aiScore, cached: false });
  } catch (err) {
    next(err);
  }
};

exports.getGrowthPrediction = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.propertyId);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    if (property.growthPrediction?.lastCalculated && Date.now() - property.growthPrediction.lastCalculated < 7 * 24 * 60 * 60 * 1000) {
      return res.json({ success: true, data: property.growthPrediction, cached: true });
    }

    const prediction = await generateGrowthPrediction(property);
    property.growthPrediction = { ...prediction, lastCalculated: new Date() };
    await property.save();
    res.json({ success: true, data: property.growthPrediction, cached: false });
  } catch (err) {
    next(err);
  }
};

exports.getLegalAnalysis = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.propertyId);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    if (property.legalAnalysis?.lastAnalyzed && Date.now() - property.legalAnalysis.lastAnalyzed < 30 * 24 * 60 * 60 * 1000) {
      return res.json({ success: true, data: property.legalAnalysis, cached: true });
    }

    let analysis;
    try {
      analysis = await analyzeLegalRisks(property);
    } catch (providerErr) {
      // The upstream provider's message is not safe to forward: it echoes the
      // API key format and links to the vendor console. An unconfigured or
      // failing dependency is also not a server fault of ours — 503 lets the
      // client degrade gracefully instead of showing a generic crash.
      console.error('Legal analysis provider failed:', providerErr.message);
      return res.status(503).json({
        success: false,
        message: 'Legal analysis is temporarily unavailable. Please try again later.',
      });
    }

    property.legalAnalysis = { ...analysis, lastAnalyzed: new Date() };
    await property.save();
    res.json({ success: true, data: property.legalAnalysis, cached: false });
  } catch (err) {
    next(err);
  }
};

exports.generateStaging = async (req, res, next) => {
  try {
    const { roomDescription, style } = req.body;
    const imageUrl = await generateStagingImage(roomDescription, style);
    if (req.params.propertyId) {
      await Property.findByIdAndUpdate(req.params.propertyId, {
        $push: { stagingImages: { url: imageUrl, roomType: roomDescription, style, isAiGenerated: true } },
      });
    }
    res.json({ success: true, data: { url: imageUrl, roomType: roomDescription, style, isAiGenerated: true } });
  } catch (err) {
    next(err);
  }
};

exports.getRecommendations = async (req, res, next) => {
  try {
    const user = req.user;
    const recentViews = await Property.find({ _id: { $in: user.searchHistory?.slice(-10).map((s) => s.query?.propertyId).filter(Boolean) } });

    const criteria = await getSmartRecommendations(user.preferences, recentViews);

    const query = { status: 'active' };
    if (criteria.recommendationCriteria?.propertyTypes?.length) {
      query.propertyType = { $in: criteria.recommendationCriteria.propertyTypes };
    }
    if (criteria.recommendationCriteria?.priceRange) {
      query.price = {
        $gte: criteria.recommendationCriteria.priceRange.min || 0,
        $lte: criteria.recommendationCriteria.priceRange.max || Infinity,
      };
    }
    if (criteria.recommendationCriteria?.cities?.length) {
      query['address.city'] = { $in: criteria.recommendationCriteria.cities };
    }

    const properties = await Property.find(query).sort('-aiScore.overall -createdAt').limit(20).populate('owner', 'name avatar');
    res.json({ success: true, data: properties, reasoning: criteria.reasoning });
  } catch (err) {
    next(err);
  }
};

exports.getProjectReport = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId).populate('builder', 'companyName');
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (project.aiReport?.lastGenerated && Date.now() - project.aiReport.lastGenerated < 7 * 24 * 60 * 60 * 1000) {
      return res.json({ success: true, data: project.aiReport, cached: true });
    }

    const report = await generateProjectReport(project);
    project.aiReport = { ...report, lastGenerated: new Date() };
    await project.save();
    res.json({ success: true, data: project.aiReport, cached: false });
  } catch (err) {
    next(err);
  }
};

exports.getEMICalculation = async (req, res) => {
  const { loanAmount, interestRate, tenure } = req.query;
  const P = Number(loanAmount);
  const annualRate = Number(interestRate);
  const n = Number(tenure); // months

  // Without this the maths yields NaN, and JSON.stringify turns NaN into null —
  // so a bad request came back as `200 { success: true, emi: null }`. A money
  // calculator failing silently is worse than one that errors.
  const invalid =
    !Number.isFinite(P) || P <= 0 ||
    !Number.isFinite(annualRate) || annualRate < 0 ||
    !Number.isFinite(n) || n <= 0;

  if (invalid) {
    return res.status(400).json({
      success: false,
      message: 'loanAmount, interestRate and tenure (in months) are required and must be positive numbers.',
    });
  }

  const r = annualRate / 12 / 100;
  // A 0% loan is simple division; the standard formula divides by zero there.
  const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - P;

  res.json({
    success: true,
    data: { emi: Math.round(emi), totalPayment: Math.round(totalPayment), totalInterest: Math.round(totalInterest), principal: P },
  });
};

exports.getAffordability = async (req, res) => {
  const { monthlyIncome, existingEMI = 0, savings = 0, interestRate = 8.5, tenure = 240 } = req.query;
  const { calculateAffordability } = require('../utils/helpers');
  const maxAffordable = calculateAffordability(Number(monthlyIncome), Number(existingEMI), Number(savings), Number(interestRate), Number(tenure));
  res.json({ success: true, data: { maxAffordablePrice: maxAffordable } });
};

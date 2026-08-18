import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { AIService } from './ai.service';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { sendSuccess, asyncHandler, AppError } from '../../utils';

export const getInvestmentScoreController = asyncHandler(async (req: Request, res: Response) => {
  if (!Types.ObjectId.isValid(req.params.propertyId)) {
    throw new AppError('Invalid property ID format', 400);
  }
  const property = await Property.findById(req.params.propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const score = await AIService.calculateInvestmentScore(property);
  return sendSuccess(res, 200, 'Investment score calculated', score);
});

export const getGrowthPredictionController = asyncHandler(async (req: Request, res: Response) => {
  if (!Types.ObjectId.isValid(req.params.propertyId)) {
    throw new AppError('Invalid property ID format', 400);
  }
  const property = await Property.findById(req.params.propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const prediction = await AIService.generateGrowthPrediction(property);
  return sendSuccess(res, 200, 'Growth prediction generated', prediction);
});

export const getLegalAnalysisController = asyncHandler(async (req: Request, res: Response) => {
  if (!Types.ObjectId.isValid(req.params.propertyId)) {
    throw new AppError('Invalid property ID format', 400);
  }
  const property = await Property.findById(req.params.propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const analysis = await AIService.analyzeLegalRisks(property);
  return sendSuccess(res, 200, 'Legal analysis completed', analysis);
});

export const generateStagingController = asyncHandler(async (req: Request, res: Response) => {
  if (req.params.propertyId && !Types.ObjectId.isValid(req.params.propertyId)) {
    throw new AppError('Invalid property ID format', 400);
  }

  const { roomDescription, style } = req.body;
  const imageUrl = await AIService.generateStagingImage(roomDescription, style);

  if (req.params.propertyId) {
    await Property.findByIdAndUpdate(req.params.propertyId, {
      $push: { stagingImages: { url: imageUrl, roomType: roomDescription, style, isAiGenerated: true } },
    });
  }

  return sendSuccess(res, 200, 'Staging image generated', {
    url: imageUrl,
    roomType: roomDescription,
    style,
    isAiGenerated: true,
  });
});

export const getEMICalculatorController = asyncHandler(async (req: Request, res: Response) => {
  const principal = Number(req.query.principal || 5000000);
  const rate = Number(req.query.rateOfInterest || 8.5);
  const tenure = Number(req.query.tenureYears || 20);

  const emiResult = AIService.calculateEMI(principal, rate, tenure);
  return sendSuccess(res, 200, 'EMI calculation completed', emiResult);
});

export const getAffordabilityController = asyncHandler(async (req: Request, res: Response) => {
  const monthlyIncome = Number(req.query.monthlyIncome || 100000);
  const existingEmi = Number(req.query.existingEmi || 0);
  const downPayment = Number(req.query.downPayment || 1000000);
  const rate = Number(req.query.rateOfInterest || 8.5);
  const tenure = Number(req.query.tenureYears || 20);

  const result = AIService.calculateAffordability(monthlyIncome, existingEmi, downPayment, rate, tenure);
  return sendSuccess(res, 200, 'Affordability calculation completed', result);
});

export const getValuationController = asyncHandler(async (req: Request, res: Response) => {
  const valuation = await AIService.calculateValuation(req.body);
  return sendSuccess(res, 200, 'Property valuation calculated successfully', valuation);
});

export const getMarketTrendsController = asyncHandler(async (req: Request, res: Response) => {
  const locality = String(req.query.locality || 'Gachibowli');
  const city = String(req.query.city || 'Hyderabad');
  const trends = await AIService.getMarketTrends(locality, city);
  return sendSuccess(res, 200, 'Market trends retrieved successfully', trends);
});

export const generateDescriptionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AIService.generateDescription(req.body);
  return sendSuccess(res, 200, 'Property description generated successfully', result);
});

export const chatAssistantController = asyncHandler(async (req: Request, res: Response) => {
  const { message, history, propertyId } = req.body;
  if (propertyId && !Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID format', 400);
  }
  const result = await AIService.chatWithAssistant(message, history, propertyId);
  return sendSuccess(res, 200, 'AI Assistant response generated', result);
});

export const getRecommendationsController = asyncHandler(async (req: Request, res: Response) => {
  const input = req.method === 'GET' ? {
    budget: req.query.budget ? Number(req.query.budget) : undefined,
    locality: req.query.locality ? String(req.query.locality) : undefined,
    city: req.query.city ? String(req.query.city) : undefined,
    propertyType: req.query.propertyType ? String(req.query.propertyType) : undefined,
    bedrooms: req.query.bedrooms ? Number(req.query.bedrooms) : undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  } : req.body;
  const result = await AIService.getRecommendations(input);
  return sendSuccess(res, 200, 'AI property recommendations generated', result);
});

export const getProjectReportController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AIService.getProjectReport(req.params.id);
  return sendSuccess(res, 200, 'AI project investment report generated', result);
});



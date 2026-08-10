import { Request, Response } from 'express';
import { AIService } from './ai.service';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { sendSuccess, asyncHandler, AppError } from '../../utils';

export const getInvestmentScoreController = asyncHandler(async (req: Request, res: Response) => {
  const property = await Property.findById(req.params.propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const score = await AIService.calculateInvestmentScore(property);
  return sendSuccess(res, 200, 'Investment score calculated', score);
});

export const getGrowthPredictionController = asyncHandler(async (req: Request, res: Response) => {
  const property = await Property.findById(req.params.propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const prediction = await AIService.generateGrowthPrediction(property);
  return sendSuccess(res, 200, 'Growth prediction generated', prediction);
});

export const getLegalAnalysisController = asyncHandler(async (req: Request, res: Response) => {
  const property = await Property.findById(req.params.propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const analysis = await AIService.analyzeLegalRisks(property);
  return sendSuccess(res, 200, 'Legal analysis completed', analysis);
});

export const generateStagingController = asyncHandler(async (req: Request, res: Response) => {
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

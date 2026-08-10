import { z } from 'zod';

export const generateStagingSchema = z.object({
  roomDescription: z.string().min(3, 'Room description is required'),
  style: z.string().default('modern'),
});

export const emiCalculationSchema = z.object({
  principal: z.coerce.number().positive('Principal amount must be greater than 0'),
  rateOfInterest: z.coerce.number().positive('Interest rate must be greater than 0'),
  tenureYears: z.coerce.number().int().positive('Tenure must be at least 1 year'),
});

export const affordabilitySchema = z.object({
  monthlyIncome: z.coerce.number().positive('Monthly income must be greater than 0'),
  existingEmi: z.coerce.number().min(0).default(0),
  downPayment: z.coerce.number().min(0).default(0),
  rateOfInterest: z.coerce.number().positive().default(8.5),
  tenureYears: z.coerce.number().int().positive().default(20),
});

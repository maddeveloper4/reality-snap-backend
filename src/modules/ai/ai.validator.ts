import { z } from 'zod';

export const generateStagingSchema = z.object({
  roomDescription: z.string().default('Staged room with modern furniture'),
  roomType: z
    .enum(['living_room', 'master_bedroom', 'modular_kitchen', 'balcony_terrace', 'home_office', 'dining_area'])
    .default('living_room'),
  style: z
    .enum([
      'modern_minimalist',
      'contemporary_indian',
      'scandinavian',
      'luxury_classical',
      'boho_chic',
      'industrial_loft',
      'modern',
    ])
    .default('modern_minimalist'),
  furnishingLevel: z
    .enum(['fully_furnished', 'semi_furnished', 'minimalist'])
    .default('fully_furnished'),
  inputImageUrl: z.string().url().or(z.string().regex(/^\/?uploads\//)).optional(),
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

export const valuationSchema = z.object({
  locality: z.string().min(1, 'Locality is required'),
  city: z.string().default('Hyderabad'),
  areaSqFt: z.coerce.number().positive('Area in sqft must be positive'),
  bedrooms: z.coerce.number().optional(),
  propertyType: z.string().optional(),
});

export const marketTrendsSchema = z.object({
  locality: z.string().min(1, 'Locality is required'),
  city: z.string().default('Hyderabad'),
});

export const generateDescriptionSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  propertyType: z.string().min(1, 'Property type is required'),
  locality: z.string().min(1, 'Locality is required'),
  city: z.string().default('Hyderabad'),
  bedrooms: z.number().optional(),
  amenities: z.array(z.string()).optional(),
});

export const chatAssistantSchema = z.object({
  message: z.string().min(1, 'Message text is required'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string(),
      })
    )
    .optional(),
  propertyId: z.string().optional(),
});

export const recommendationsSchema = z.object({
  budget: z.coerce.number().positive().optional(),
  locality: z.string().optional(),
  city: z.string().optional(),
  propertyType: z.string().optional(),
  bedrooms: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().default(5),
});

export const vastuAnalysisSchema = z.object({
  primaryFacing: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'])
    .default('East'),
  propertyType: z
    .enum(['apartment', 'villa', 'plot', 'independent_house', 'penthouse', 'residential', 'house', 'commercial'])
    .default('apartment'),
  locality: z.string().optional(),
  city: z.string().default('Hyderabad'),
  entranceDirection: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'])
    .optional(),
  kitchenDirection: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'])
    .optional(),
  masterBedroomDirection: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'])
    .optional(),
  poojaRoomDirection: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West', 'none'])
    .optional(),
  toiletsDirection: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'])
    .optional(),
  balconyDirection: z
    .enum(['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'])
    .optional(),
  floorShape: z.enum(['rectangular', 'square', 'l_shaped', 'irregular']).default('rectangular'),
});

export const rentalForecastSchema = z.object({
  price: z.coerce.number().positive('Property price must be greater than 0'),
  areaSqFt: z.coerce.number().positive('Area in sqft must be greater than 0'),
  locality: z.string().min(1, 'Locality is required'),
  city: z.string().default('Hyderabad'),
  propertyType: z.string().default('apartment'),
  bedrooms: z.coerce.number().int().min(0).default(2),
  furnishing: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished', 'furnished']).default('semi-furnished'),
  amenities: z.array(z.string()).optional(),
});

export const negotiationInsightsSchema = z.object({
  listingPrice: z.coerce.number().positive('Listing price must be greater than 0'),
  locality: z.string().min(1, 'Locality is required'),
  city: z.string().default('Hyderabad'),
  areaSqFt: z.coerce.number().positive().optional(),
  daysOnMarket: z.coerce.number().min(0).default(30),
  conditionRating: z.coerce.number().min(1).max(5).default(4),
  propertyType: z.string().optional(),
  buyerBudget: z.coerce.number().positive().optional(),
});

export const neighborhoodScoreSchema = z.object({
  locality: z.string().min(1, 'Locality is required'),
  city: z.string().default('Hyderabad'),
  propertyType: z.string().optional(),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
});

export type GenerateStagingInput = z.infer<typeof generateStagingSchema>;
export type NegotiationInsightsInput = z.infer<typeof negotiationInsightsSchema>;
export type NeighborhoodScoreInput = z.infer<typeof neighborhoodScoreSchema>;
export type VastuAnalysisInput = z.infer<typeof vastuAnalysisSchema>;
export type RentalForecastInput = z.infer<typeof rentalForecastSchema>;


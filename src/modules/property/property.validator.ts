import { z } from 'zod';

export const PROPERTY_TYPES = [
  'apartment',
  'villa',
  'plot',
  'commercial',
  'office',
  'land',
  'house',
  'independent_house',
  'penthouse',
  'studio',
  'shop',
  'warehouse',
  'residential_plot',
  'commercial_plot',
  'agricultural_land',
  'residential',
  'factory',
  'industrial_plot',
  'cold_storage',
  'hotel_resort',
  'serviced_apartment',
  'builder_floor',
  'farmhouse',
  'farm_land',
  'coworking',
] as const;

export const createPropertySchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(160),
  description: z.string().min(10, 'Description must be at least 10 characters').max(6000),
  price: z.number().positive('Price must be greater than 0'),
  listingType: z.enum(['sale', 'rent', 'lease', 'buy', 'sell']),
  propertyType: z.enum(PROPERTY_TYPES),
  propertySubType: z.string().optional(),
  address: z.object({
    line1: z.string().optional(),
    street: z.string().optional(),
    landmark: z.string().optional(),
    locality: z.string().min(1, 'Locality is required'),
    city: z.string().min(1, 'City is required'),
    state: z.preprocess((val: any) => (!val || typeof val !== 'string' || !val.trim() ? 'Telangana' : val.trim()), z.string()).default('Telangana'),
    pincode: z.string().optional(),
    country: z.string().default('India'),
  }),
  location: z
    .object({
      type: z.literal('Point').default('Point'),
      coordinates: z.tuple([z.number(), z.number()]), // [lng, lat]
    })
    .optional(),
  parcelPolygon: z
    .object({
      type: z.literal('Polygon').default('Polygon'),
      coordinates: z
        .array(
          z.array(z.tuple([z.number(), z.number()])).min(4, 'Polygon linear ring must have at least 4 coordinate points')
        )
        .min(1, 'Polygon must have at least one outer ring'),
    })
    .optional(),
  parcelAreaSqm: z.number().nonnegative().optional(),
  parcelAreaSqFt: z.number().nonnegative().optional(),
  features: z.object({
    bedrooms: z.number().min(0).optional(),
    bathrooms: z.number().min(0).optional(),
    balconies: z.number().min(0).optional(),
    areaSqFt: z.number().positive('Area in sqft is required'),
    furnishing: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished', 'furnished']).optional(),
    parking: z.number().min(0).optional(),
    floorNumber: z.number().optional(),
    floor: z.number().optional(),
    totalFloors: z.number().optional(),
    facing: z.string().optional(),
    age: z.string().optional(),
    possessionStatus: z.string().optional(),
  }),
  briefing: z.string().optional(),
  highlights: z
    .array(
      z.object({
        icon: z.string().min(1, 'Icon is required'),
        title: z.string().min(1, 'Title is required'),
        description: z.string().min(1, 'Description is required'),
      })
    )
    .optional(),
  amenities: z.array(z.string()).default([]),
  media: z
    .array(
      z.object({
        url: z.string().url('Invalid media URL').or(z.string().regex(/^\/?uploads\//)),
        thumbnailUrl: z.string().url().or(z.string().regex(/^\/?uploads\//)).optional(),
        caption: z.string().optional(),
        order: z.number().default(0),
      })
    )
    .default([]),
  videoUrl: z.string().url('Invalid video URL').or(z.string().regex(/^\/?uploads\//)).optional(),
  videoUrls: z.array(z.string().url().or(z.string().regex(/^\/?uploads\//))).optional(),
  virtualTourUrl: z.string().url('Invalid virtual tour URL').or(z.string().regex(/^\/?uploads\//)).optional().or(z.literal('')),
  ownershipDocument: z.string().optional(),
  builder: z.string().optional(),
  project: z.string().optional(),
  reraNumber: z.string().optional(),
  floorPlanUrl: z.string().url('Invalid floor plan URL').or(z.string().regex(/^\/?uploads\//)).optional(),
  brochureUrl: z.string().url('Invalid brochure URL').or(z.string().regex(/^\/?uploads\//)).optional(),
  deposit: z.number().min(0).optional(),
  operatingExpense: z.number().min(0).optional(),
  maintenanceFee: z.number().min(0).optional(),
  maintenancePeriod: z.enum(['monthly', 'quarterly', 'yearly', 'one-time']).optional(),
  priceSheetUrl: z.string().url('Invalid price sheet URL').or(z.string().regex(/^\/?uploads\//)).optional().or(z.literal('')),
  priceSheetName: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export const updatePropertySchema = createPropertySchema.partial();

export const draftAddressSchema = z
  .object({
    line1: z.string().optional(),
    street: z.string().optional(),
    landmark: z.string().optional(),
    locality: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    country: z.string().optional().default('India'),
  })
  .partial();

export const draftFeaturesSchema = z
  .object({
    bedrooms: z.number().min(0).optional(),
    bathrooms: z.number().min(0).optional(),
    balconies: z.number().min(0).optional(),
    areaSqFt: z.number().nonnegative().optional(),
    furnishing: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished', 'furnished']).optional(),
    parking: z.number().min(0).optional(),
    floorNumber: z.number().optional(),
    floor: z.number().optional(),
    totalFloors: z.number().optional(),
    facing: z.string().optional(),
    age: z.string().optional(),
    possessionStatus: z.string().optional(),
  })
  .partial();

export const savePropertyDraftSchema = z.object({
  draftId: z.string().optional(),
  title: z.string().max(160).optional(),
  description: z.string().max(6000).optional(),
  price: z.number().min(0).optional(),
  listingType: z.enum(['sale', 'rent', 'lease', 'buy', 'sell']).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  propertySubType: z.string().optional(),
  address: draftAddressSchema.optional(),
  location: z
    .object({
      type: z.literal('Point').default('Point'),
      coordinates: z.tuple([z.number(), z.number()]),
    })
    .optional(),
  parcelPolygon: z
    .object({
      type: z.literal('Polygon').default('Polygon'),
      coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
    })
    .optional(),
  parcelAreaSqm: z.number().nonnegative().optional(),
  parcelAreaSqFt: z.number().nonnegative().optional(),
  features: draftFeaturesSchema.optional(),
  briefing: z.string().optional(),
  highlights: z
    .array(
      z.object({
        icon: z.string().optional(),
        title: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .optional(),
  amenities: z.array(z.string()).optional(),
  media: z
    .array(
      z.object({
        url: z.string(),
        thumbnailUrl: z.string().optional(),
        caption: z.string().optional(),
        order: z.number().optional(),
      })
    )
    .optional(),
  videoUrl: z.string().optional().or(z.literal('')),
  videoUrls: z.array(z.string()).optional(),
  virtualTourUrl: z.string().optional().or(z.literal('')),
  ownershipDocument: z.string().optional(),
  builder: z.string().optional(),
  project: z.string().optional(),
  reraNumber: z.string().optional(),
  floorPlanUrl: z.string().optional(),
  brochureUrl: z.string().optional(),
  deposit: z.number().min(0).optional(),
  operatingExpense: z.number().min(0).optional(),
  maintenanceFee: z.number().min(0).optional(),
  maintenancePeriod: z.enum(['monthly', 'quarterly', 'yearly', 'one-time']).optional(),
  priceSheetUrl: z.string().optional().or(z.literal('')),
  priceSheetName: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export const publishPropertySchema = createPropertySchema.partial();

export const propertyQuerySchema = z.object({
  status: z.enum(['draft', 'available', 'sold', 'rented', 'pending', 'in-auction', 'expired', 'rejected', 'all']).optional(),
  city: z.string().optional(),
  locality: z.string().optional(),
  listingType: z.enum(['sale', 'rent', 'lease', 'buy', 'sell']).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  propertySubType: z.string().optional(),
  furnishing: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished', 'furnished']).optional(),
  possessionStatus: z.string().optional(),
  isVerified: z
    .preprocess((v) => {
      if (v === 'true' || v === true) return true;
      if (v === 'false' || v === false) return false;
      return undefined;
    }, z.boolean().optional()),
  project: z.string().optional(),
  builder: z.string().optional(),
  agentId: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  bedrooms: z.coerce.number().optional(),
  bathrooms: z.coerce.number().optional(),
  minAreaSqFt: z.coerce.number().optional(),
  maxAreaSqFt: z.coerce.number().optional(),
  search: z.string().optional(),
  polygon: z.any().optional(),
  nearLat: z.coerce.number().optional(),
  nearLng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().default(10),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z
    .preprocess(
      (v) => (v === '-views' ? 'views' : v === '-createdAt' ? 'newest' : v),
      z.enum(['price_asc', 'price_desc', 'newest', 'views']).default('newest')
    ),
  sortBy: z
    .preprocess(
      (v) => (v === '-views' ? 'views' : v === '-createdAt' ? 'newest' : v),
      z.enum(['price_asc', 'price_desc', 'newest', 'views'])
    )
    .optional(),
});

export const polygonSearchSchema = z.object({
  polygon: z.any({ required_error: 'Polygon coordinates or GeoJSON geometry object is required' }),
  city: z.string().optional(),
  locality: z.string().optional(),
  listingType: z.enum(['sale', 'rent', 'lease', 'buy', 'sell']).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  furnishing: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished', 'furnished']).optional(),
  possessionStatus: z.string().optional(),
  isVerified: z
    .preprocess((v) => {
      if (v === 'true' || v === true) return true;
      if (v === 'false' || v === false) return false;
      return undefined;
    }, z.boolean().optional()),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  bedrooms: z.coerce.number().optional(),
  limit: z.coerce.number().min(1).max(100).default(50),
});

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  maxDistanceKm: z.coerce.number().default(10),
  maxDistance: z.coerce.number().optional(),
  limit: z.coerce.number().min(1).max(50).default(10),
});

export const mapQuerySchema = z.object({
  swLat: z.coerce.number(),
  swLng: z.coerce.number(),
  neLat: z.coerce.number(),
  neLng: z.coerce.number(),
});

export const compareQuerySchema = z.object({
  ids: z.string().min(1, 'Property IDs comma-separated string required'),
});

export const updateStatusSchema = z.object({
  status: z.enum(['draft', 'available', 'sold', 'rented', 'pending', 'in-auction', 'expired', 'rejected']),
});

export const upgradeTierSchema = z.object({
  listingTier: z.enum(['basic', 'featured', 'premium']),
});

export const reportPropertySchema = z.object({
  reason: z.string().min(3, 'Reason must be at least 3 characters'),
  description: z.string().optional(),
});

export const exploreBundleQuerySchema = z.object({
  city: z.string().optional(),
});

export const savedPropertiesQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
  category: z.enum(['all', 'buy', 'sale', 'rent', 'lease', 'new_projects', 'newProjects', 'commercial']).default('all'),
  sortBy: z.enum(['newest', 'price_asc', 'price_desc', 'views']).default('newest'),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type SavePropertyDraftInput = z.infer<typeof savePropertyDraftSchema>;
export type PublishPropertyInput = z.infer<typeof publishPropertySchema>;
export type PropertyQueryInput = z.infer<typeof propertyQuerySchema>;
export type SavedPropertiesQueryInput = z.infer<typeof savedPropertiesQuerySchema>;
export type PolygonSearchInput = z.infer<typeof polygonSearchSchema>;
export type NearbyQueryInput = z.infer<typeof nearbyQuerySchema>;
export type MapQueryInput = z.infer<typeof mapQuerySchema>;
export type CompareQueryInput = z.infer<typeof compareQuerySchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type UpgradeTierInput = z.infer<typeof upgradeTierSchema>;
export type ReportPropertyInput = z.infer<typeof reportPropertySchema>;
export type ExploreBundleQueryInput = z.infer<typeof exploreBundleQuerySchema>;

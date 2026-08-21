import { MEDIA_CATALOG } from './media-catalog';

export interface IProjectData {
  name: string;
  slug: string;
  builderSlug: string;
  description: string;
  projectType: 'residential' | 'commercial' | 'mixed';
  status: 'upcoming' | 'under_construction' | 'ready_to_move';
  possessionDate: Date;
  reraNumber: string;
  reraDetails: {
    reraNumber: string;
    reraState: string;
    reraValidTill: Date;
    reraApproved: boolean;
    reraRegistrationUrl: string;
  };
  totalUnits: number;
  availableUnits: number;
  priceRange: {
    min: number;
    max: number;
  };
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  parcelPolygon: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  parcelAreaSqFt: number;
  address: {
    line1: string;
    locality: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  amenities: string[];
  unitConfigurations: Array<{
    name: string;
    minAreaSqFt: number;
    maxAreaSqFt: number;
    minPrice: number;
    maxPrice: number;
    carpetAreaSqFt: number;
    superBuiltUpAreaSqFt: number;
    bedrooms: number;
    bathrooms: number;
    availableUnits: number;
  }>;
  floorPlans: Array<{
    configurationName: string;
    superBuiltUpAreaSqFt: number;
    carpetAreaSqFt: number;
    bedrooms: number;
    bathrooms: number;
    floorPlanImage: string;
    startingPrice: number;
    description: string;
  }>;
  milestones: Array<{
    title: string;
    description: string;
    targetDate: Date;
    completionDate?: Date;
    status: 'completed' | 'in_progress' | 'pending';
    order: number;
    mediaUrl?: string;
  }>;
  bankPartners: Array<{
    name: string;
    logoUrl: string;
    maxLoanPercentage: number;
    startingRoi: number;
    preApproved: boolean;
    contactPerson: string;
    contactPhone: string;
  }>;
  documents: Array<{
    name: string;
    url: string;
    fileType: string;
    category: 'brochure' | 'floor_plan' | 'rera_certificate' | 'approval' | 'master_plan';
    uploadedAt: Date;
  }>;
  media: Array<{
    url: string;
    caption: string;
    order: number;
    tag: string;
  }>;
  virtualTourUrl: string;
  videoWalkthroughUrl: string;
  masterPlanUrl: string;
  viewsCount: number;
  inquiriesCount: number;
  siteVisitsCount: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
}

export const PROJECTS_DATA: IProjectData[] = [
  // 1. Palm Residency Project (Prestige Group - Hyderabad)
  {
    name: 'Palm Residency Project',
    slug: 'palm-residency-project',
    builderSlug: 'prestige-group',
    description:
      'Palm Residency by Prestige Group is a signature residential enclave in Mega Hills, Madhapur. Featuring 4 high-rise luxury towers with panoramic green views, Olympic swimming pool, 35,000 sq.ft clubhouse, and EV infrastructure.',
    projectType: 'residential',
    status: 'under_construction',
    possessionDate: new Date('2026-12-31'),
    reraNumber: 'P02400005432',
    reraDetails: {
      reraNumber: 'P02400005432',
      reraState: 'Telangana',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.telangana.gov.in',
    },
    totalUnits: 480,
    availableUnits: 62,
    priceRange: { min: 28000000, max: 45000000 },
    location: { type: 'Point', coordinates: [78.3888, 17.4475] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.388, 17.447],
          [78.39, 17.447],
          [78.39, 17.449],
          [78.388, 17.449],
          [78.388, 17.447],
        ],
      ],
    },
    parcelAreaSqFt: 350000,
    address: {
      line1: 'Palm Residency Enclave, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    amenities: [
      'Olympic Swimming Pool',
      'Grand 35,000 sq.ft Clubhouse',
      'Squash & Badminton Courts',
      'Biophilic Landscaped Parks',
      'EV Charging Bays',
      '24/7 Multi-Tier Security',
    ],
    unitConfigurations: [
      {
        name: '3 BHK Luxury Classic',
        minAreaSqFt: 2450,
        maxAreaSqFt: 2800,
        minPrice: 28000000,
        maxPrice: 37500000,
        carpetAreaSqFt: 1850,
        superBuiltUpAreaSqFt: 2800,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 40,
      },
      {
        name: '4 BHK Sky Suite',
        minAreaSqFt: 3400,
        maxAreaSqFt: 3900,
        minPrice: 38000000,
        maxPrice: 45000000,
        carpetAreaSqFt: 2600,
        superBuiltUpAreaSqFt: 3900,
        bedrooms: 4,
        bathrooms: 4,
        availableUnits: 22,
      },
    ],
    floorPlans: [
      {
        configurationName: '3 BHK Luxury Classic',
        superBuiltUpAreaSqFt: 2800,
        carpetAreaSqFt: 1850,
        bedrooms: 3,
        bathrooms: 3,
        floorPlanImage: MEDIA_CATALOG.floorPlans[1],
        startingPrice: 28000000,
        description: 'Optimized vastu-compliant 3BHK layout with corner balconies.',
      },
    ],
    milestones: [
      {
        title: 'Foundation & Deep Piling',
        description: 'Substructure and basement retaining wall complete.',
        targetDate: new Date('2024-03-31'),
        completionDate: new Date('2024-03-25'),
        status: 'completed',
        order: 1,
      },
      {
        title: 'Tower Superstructure RCC Work',
        description: 'Casting of floor slabs up to 28th floor in progress.',
        targetDate: new Date('2025-11-30'),
        status: 'in_progress',
        order: 2,
      },
      {
        title: 'Final Handover & OC Received',
        description: 'Finishing touches, landscaping, and handover.',
        targetDate: new Date('2026-12-31'),
        status: 'pending',
        order: 3,
      },
    ],
    bankPartners: [
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 85,
        startingRoi: 8.35,
        preApproved: true,
        contactPerson: 'Suresh Varma',
        contactPhone: '+919844455566',
      },
      {
        name: 'Bank of Baroda',
        logoUrl: MEDIA_CATALOG.bankLogos.bob,
        maxLoanPercentage: 80,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Manoj Joshi',
        contactPhone: '+919822233344',
      },
      {
        name: 'Canara Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.canara,
        maxLoanPercentage: 80,
        startingRoi: 8.45,
        preApproved: true,
        contactPerson: 'Prakash Rao',
        contactPhone: '+919833344455',
      },
      {
        name: 'Axis Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.axis,
        maxLoanPercentage: 85,
        startingRoi: 8.5,
        preApproved: true,
        contactPerson: 'Amitabh Sen',
        contactPhone: '+919855566677',
      },
      {
        name: 'ICICI Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.icici,
        maxLoanPercentage: 85,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Rohit Mathur',
        contactPhone: '+919866677788',
      },
    ],
    documents: [
      {
        name: 'Project Brochure',
        url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileType: 'pdf',
        category: 'brochure',
        uploadedAt: new Date('2024-01-10'),
      },
      {
        name: 'RERA Sanction Order',
        url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileType: 'pdf',
        category: 'rera_certificate',
        uploadedAt: new Date('2024-01-10'),
      },
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Palm Residency Skyline Towers', order: 0, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Luxury Living & Balcony', order: 1, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[0], caption: 'Infinity Pool & Deck', order: 2, tag: 'amenities' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[1],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[1],
    viewsCount: 14200,
    inquiriesCount: 380,
    siteVisitsCount: 190,
    rating: 4.8,
    reviewCount: 45,
    isFeatured: true,
  },

  // 2. Serenity Towers (SHOBHA Limited - Hyderabad)
  {
    name: 'Serenity Towers',
    slug: 'serenity-towers',
    builderSlug: 'shobha-limited',
    description:
      'Serenity Towers by SHOBHA Limited offers German precast engineered high-rise residences in Mega Hills, Madhapur. Known for acoustic insulation, zero-void concrete finishes, and IGBC Platinum sustainability ratings.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2025-06-30'),
    reraNumber: 'P02400005781',
    reraDetails: {
      reraNumber: 'P02400005781',
      reraState: 'Telangana',
      reraValidTill: new Date('2029-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.telangana.gov.in',
    },
    totalUnits: 320,
    availableUnits: 38,
    priceRange: { min: 31000000, max: 48000000 },
    location: { type: 'Point', coordinates: [78.3883, 17.4489] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.3875, 17.448],
          [78.3895, 17.448],
          [78.3895, 17.45],
          [78.3875, 17.45],
          [78.3875, 17.448],
        ],
      ],
    },
    parcelAreaSqFt: 280000,
    address: {
      line1: 'Tower 2, Serenity Towers, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    amenities: [
      'Infinity Skyline Pool',
      'German Engineered Glazing',
      'Clubhouse & Gymnasium',
      'EV Charging Bays',
      'Full DG Power Backup',
    ],
    unitConfigurations: [
      {
        name: '3 BHK High Floor',
        minAreaSqFt: 2500,
        maxAreaSqFt: 2800,
        minPrice: 31000000,
        maxPrice: 38000000,
        carpetAreaSqFt: 1800,
        superBuiltUpAreaSqFt: 2500,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 25,
      },
    ],
    floorPlans: [
      {
        configurationName: '3 BHK High Floor',
        superBuiltUpAreaSqFt: 2500,
        carpetAreaSqFt: 1800,
        bedrooms: 3,
        bathrooms: 3,
        floorPlanImage: MEDIA_CATALOG.floorPlans[1],
        startingPrice: 31000000,
        description: 'Vastu aligned 3BHK layout.',
      },
    ],
    milestones: [
      {
        title: 'Project Completion & OC',
        description: 'Occupancy certificate received from GHMC.',
        targetDate: new Date('2025-06-30'),
        completionDate: new Date('2025-06-15'),
        status: 'completed',
        order: 1,
      },
    ],
    bankPartners: [
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 85,
        startingRoi: 8.35,
        preApproved: true,
        contactPerson: 'Suresh Varma',
        contactPhone: '+919844455566',
      },
      {
        name: 'ICICI Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.icici,
        maxLoanPercentage: 85,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Rohit Mathur',
        contactPhone: '+919866677788',
      },
      {
        name: 'Axis Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.axis,
        maxLoanPercentage: 85,
        startingRoi: 8.5,
        preApproved: true,
        contactPerson: 'Amitabh Sen',
        contactPhone: '+919855566677',
      },
      {
        name: 'Canara Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.canara,
        maxLoanPercentage: 80,
        startingRoi: 8.45,
        preApproved: true,
        contactPerson: 'Prakash Rao',
        contactPhone: '+919833344455',
      },
      {
        name: 'Bank of Baroda',
        logoUrl: MEDIA_CATALOG.bankLogos.bob,
        maxLoanPercentage: 80,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Manoj Joshi',
        contactPhone: '+919822233344',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[4], caption: 'Serenity Towers Exterior', order: 0, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Living Room Panorama View', order: 1, tag: 'interior' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[0],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[1],
    viewsCount: 9800,
    inquiriesCount: 240,
    siteVisitsCount: 110,
    rating: 4.9,
    reviewCount: 38,
    isFeatured: true,
  },

  // 3. Sunshine Green Acres (Sunshine Homes - Hyderabad)
  {
    name: 'Sunshine Green Acres',
    slug: 'sunshine-green-acres',
    builderSlug: 'sunshine-homes',
    description:
      'Exclusive boutique luxury villa enclave developed by Sunshine Homes in Shankarpally. Gated layout with organic farming orchards, clubhouse, and private lap pools.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2025-03-31'),
    reraNumber: 'P02400006201',
    reraDetails: {
      reraNumber: 'P02400006201',
      reraState: 'Telangana',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.telangana.gov.in',
    },
    totalUnits: 75,
    availableUnits: 14,
    priceRange: { min: 5100000, max: 25000000 },
    location: { type: 'Point', coordinates: [78.1325, 17.4522] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.13, 17.45],
          [78.135, 17.45],
          [78.135, 17.455],
          [78.13, 17.455],
          [78.13, 17.45],
        ],
      ],
    },
    parcelAreaSqFt: 500000,
    address: {
      line1: 'Green Acres Township, Shankarpally Road',
      locality: 'Shankarpally',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '501203',
      country: 'India',
    },
    amenities: [
      'Gated Layout with 40ft CC Roads',
      'Underground Cabling & Drainage',
      'Clubhouse with Pool',
      'Orchard Walkways',
      '24/7 Security Gate',
    ],
    unitConfigurations: [
      {
        name: '300 Sq.Yds Villa Plot',
        minAreaSqFt: 2700,
        maxAreaSqFt: 2700,
        minPrice: 5100000,
        maxPrice: 6000000,
        carpetAreaSqFt: 2700,
        superBuiltUpAreaSqFt: 2700,
        bedrooms: 0,
        bathrooms: 0,
        availableUnits: 14,
      },
    ],
    floorPlans: [],
    milestones: [],
    bankPartners: [
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 80,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Suresh Varma',
        contactPhone: '+919844455566',
      },
      {
        name: 'ICICI Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.icici,
        maxLoanPercentage: 80,
        startingRoi: 8.45,
        preApproved: true,
        contactPerson: 'Rohit Mathur',
        contactPhone: '+919866677788',
      },
      {
        name: 'Axis Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.axis,
        maxLoanPercentage: 80,
        startingRoi: 8.5,
        preApproved: true,
        contactPerson: 'Amitabh Sen',
        contactPhone: '+919855566677',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[7], caption: 'Green Acres Gated Layout', order: 0, tag: 'exterior' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[0],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[0],
    viewsCount: 6400,
    inquiriesCount: 180,
    siteVisitsCount: 75,
    rating: 4.8,
    reviewCount: 22,
    isFeatured: false,
  },
];

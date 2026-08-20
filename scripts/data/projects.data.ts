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
  // 1. Prestige High Fields (Hyderabad)
  {
    name: 'Prestige High Fields',
    slug: 'prestige-high-fields',
    builderSlug: 'prestige-estates-projects',
    description:
      'Prestige High Fields is Hyderabad’s first Disney-themed luxury gated township located right behind Continental Hospital in Financial District, Nanakramguda. Offering 10 high-rise towers rising 42 storeys with grand clubhouses, sports complexes, and private cinema lounges.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2024-06-30'),
    reraNumber: 'P02400000452',
    reraDetails: {
      reraNumber: 'P02400000452',
      reraState: 'Telangana',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.telangana.gov.in',
    },
    totalUnits: 2240,
    availableUnits: 84,
    priceRange: { min: 14500000, max: 48000000 },
    location: { type: 'Point', coordinates: [78.3498, 17.4168] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.348, 17.415],
          [78.352, 17.415],
          [78.353, 17.419],
          [78.347, 17.418],
          [78.348, 17.415],
        ],
      ],
    },
    parcelAreaSqFt: 950000,
    address: {
      line1: 'Behind Continental Hospital, Financial District',
      locality: 'Nanakramguda',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500032',
      country: 'India',
    },
    amenities: [
      'Disney Themed Clubhouse',
      'Infinity Rooftop Pool',
      'Squash Court',
      'Badminton Arena',
      'EV Charging Bays',
      'Jogging Track & Zen Garden',
      '24x7 Multi-tier Security',
      'Mini Theatre & Amphitheatre',
    ],
    unitConfigurations: [
      {
        name: '2 BHK Luxury',
        minAreaSqFt: 1283,
        maxAreaSqFt: 1492,
        minPrice: 14500000,
        maxPrice: 17500000,
        carpetAreaSqFt: 980,
        superBuiltUpAreaSqFt: 1350,
        bedrooms: 2,
        bathrooms: 2,
        availableUnits: 24,
      },
      {
        name: '3 BHK Premier',
        minAreaSqFt: 1742,
        maxAreaSqFt: 1993,
        minPrice: 21500000,
        maxPrice: 26500000,
        carpetAreaSqFt: 1380,
        superBuiltUpAreaSqFt: 1850,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 42,
      },
      {
        name: '4 BHK Sky Suite',
        minAreaSqFt: 2713,
        maxAreaSqFt: 2848,
        minPrice: 38000000,
        maxPrice: 48000000,
        carpetAreaSqFt: 2100,
        superBuiltUpAreaSqFt: 2780,
        bedrooms: 4,
        bathrooms: 4,
        availableUnits: 18,
      },
    ],
    floorPlans: [
      {
        configurationName: '2 BHK Luxury Plan',
        superBuiltUpAreaSqFt: 1350,
        carpetAreaSqFt: 980,
        bedrooms: 2,
        bathrooms: 2,
        floorPlanImage: MEDIA_CATALOG.floorPlans[0],
        startingPrice: 14500000,
        description: 'Vastu compliant 2BHK with expansive balcony and utility area.',
      },
      {
        configurationName: '3 BHK Premier Plan',
        superBuiltUpAreaSqFt: 1850,
        carpetAreaSqFt: 1380,
        bedrooms: 3,
        bathrooms: 3,
        floorPlanImage: MEDIA_CATALOG.floorPlans[1],
        startingPrice: 21500000,
        description: 'Corner 3BHK unit offering 270-degree panoramic city views.',
      },
    ],
    milestones: [
      {
        title: 'Foundation & Deep Piling',
        description: 'Completed 100% piling and subterranean raft foundations.',
        targetDate: new Date('2021-03-31'),
        completionDate: new Date('2021-03-15'),
        status: 'completed',
        order: 1,
      },
      {
        title: 'Tower Superstructure RCC Work',
        description: 'Completed 42 storeys structural concrete casting across all 10 towers.',
        targetDate: new Date('2023-08-30'),
        completionDate: new Date('2023-07-20'),
        status: 'completed',
        order: 2,
      },
      {
        title: 'Final Handover & OC Received',
        description: 'Occupancy Certificate granted by GHMC and keys handed over.',
        targetDate: new Date('2024-06-30'),
        completionDate: new Date('2024-06-15'),
        status: 'completed',
        order: 3,
      },
    ],
    bankPartners: [
      {
        name: 'HDFC Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.hdfc,
        maxLoanPercentage: 85,
        startingRoi: 8.35,
        preApproved: true,
        contactPerson: 'Karan Mehra',
        contactPhone: '+919811122233',
      },
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 80,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Suresh Varma',
        contactPhone: '+919844455566',
      },
    ],
    documents: [
      {
        name: 'Prestige High Fields Brochure',
        url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileType: 'pdf',
        category: 'brochure',
        uploadedAt: new Date(),
      },
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Main High-Rise Tower Elevation', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Signature Living Lounge', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[0], caption: 'Infinity Rooftop Pool View', order: 3, tag: 'amenities' },
      { url: MEDIA_CATALOG.bedrooms[0], caption: 'Master Bedroom Suite', order: 4, tag: 'interior' },
      { url: MEDIA_CATALOG.kitchens[0], caption: 'Gourmet Italian Marble Kitchen', order: 5, tag: 'interior' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[0],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[3],
    viewsCount: 14250,
    inquiriesCount: 382,
    siteVisitsCount: 145,
    rating: 4.8,
    reviewCount: 46,
    isFeatured: true,
  },

  // 2. DLF The Camellias (Gurgaon)
  {
    name: 'DLF The Camellias',
    slug: 'dlf-the-camellias',
    builderSlug: 'dlf-luxury-living',
    description:
      'DLF The Camellias is the crowning jewel on Golf Course Road, Gurgaon. Setting unprecedented benchmarks in super-luxury residential living with private 7,500 sq.ft apartments, LEED Platinum certification, and an expansive 1.3 million sq.ft private lake club.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2023-12-31'),
    reraNumber: 'HRERA-PKL-GGM-123-2017',
    reraDetails: {
      reraNumber: 'HRERA-PKL-GGM-123-2017',
      reraState: 'Haryana',
      reraValidTill: new Date('2027-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://haryanarera.gov.in',
    },
    totalUnits: 429,
    availableUnits: 14,
    priceRange: { min: 280000000, max: 750000000 },
    location: { type: 'Point', coordinates: [77.1025, 28.4595] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [77.1, 28.455],
          [77.106, 28.455],
          [77.107, 28.463],
          [77.099, 28.462],
          [77.1, 28.455],
        ],
      ],
    },
    parcelAreaSqFt: 1850000,
    address: {
      line1: 'Golf Course Road, DLF Phase 5, Sector 42',
      locality: 'Golf Course Road',
      city: 'Gurgaon',
      state: 'Haryana',
      pincode: '122002',
      country: 'India',
    },
    amenities: [
      'Private 18-Hole Arnold Palmer Golf Course Access',
      '1.3M sq.ft Private Lake Clubhouse',
      'Helipad Facility',
      'Michelin-curated Dining Pavilions',
      'Indoor Heated Olympic Pool',
      'Customized Wine Cellars',
      'Private Concierge & Chauffeur Lounge',
    ],
    unitConfigurations: [
      {
        name: '4 BHK Grand Residence',
        minAreaSqFt: 7400,
        maxAreaSqFt: 7800,
        minPrice: 280000000,
        maxPrice: 380000000,
        carpetAreaSqFt: 5800,
        superBuiltUpAreaSqFt: 7500,
        bedrooms: 4,
        bathrooms: 5,
        availableUnits: 8,
      },
      {
        name: 'Sky Penthouse Duplex',
        minAreaSqFt: 11000,
        maxAreaSqFt: 16000,
        minPrice: 550000000,
        maxPrice: 750000000,
        carpetAreaSqFt: 9200,
        superBuiltUpAreaSqFt: 13500,
        bedrooms: 6,
        bathrooms: 7,
        availableUnits: 3,
      },
    ],
    floorPlans: [
      {
        configurationName: '4 BHK Grand Residence Layout',
        superBuiltUpAreaSqFt: 7500,
        carpetAreaSqFt: 5800,
        bedrooms: 4,
        bathrooms: 5,
        floorPlanImage: MEDIA_CATALOG.floorPlans[2],
        startingPrice: 280000000,
        description: 'Double height 12-ft ceiling layout with 180-degree golf course views.',
      },
    ],
    milestones: [
      {
        title: 'Project Completion & OC',
        description: 'Full completion and private concierge handover.',
        targetDate: new Date('2023-12-31'),
        completionDate: new Date('2023-11-20'),
        status: 'completed',
        order: 1,
      },
    ],
    bankPartners: [
      {
        name: 'HDFC Wealth',
        logoUrl: MEDIA_CATALOG.bankLogos.hdfc,
        maxLoanPercentage: 75,
        startingRoi: 8.25,
        preApproved: true,
        contactPerson: 'Aditya Birla Advisory',
        contactPhone: '+911244990011',
      },
    ],
    documents: [
      {
        name: 'The Camellias Luxury Monograph',
        url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileType: 'pdf',
        category: 'brochure',
        uploadedAt: new Date(),
      },
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[1], caption: 'Iconic Lakefront Facade', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[4], caption: 'Curated 7,500 sq.ft Penthouse Living', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[3], caption: 'Private Lake Promenade & Landscaping', order: 3, tag: 'amenities' },
      { url: MEDIA_CATALOG.bathrooms[0], caption: 'Italian Travertine Spa Bath', order: 4, tag: 'interior' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[1],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[3],
    viewsCount: 28900,
    inquiriesCount: 198,
    siteVisitsCount: 65,
    rating: 4.9,
    reviewCount: 28,
    isFeatured: true,
  },

  // 3. Godrej Golf Links (Greater Noida)
  {
    name: 'Godrej Golf Links',
    slug: 'godrej-golf-links',
    builderSlug: 'godrej-properties-ltd',
    description:
      'Godrej Golf Links is a 100-acre master-planned township with 9-hole golf course, private luxury villas, sports academy by international coaches, and resort-style low-density living.',
    projectType: 'residential',
    status: 'under_construction',
    possessionDate: new Date('2026-12-31'),
    reraNumber: 'UPRERAPRJ2125',
    reraDetails: {
      reraNumber: 'UPRERAPRJ2125',
      reraState: 'Uttar Pradesh',
      reraValidTill: new Date('2027-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://up-rera.in',
    },
    totalUnits: 650,
    availableUnits: 120,
    priceRange: { min: 25000000, max: 85000000 },
    location: { type: 'Point', coordinates: [77.502, 28.474] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [77.498, 28.47],
          [77.508, 28.47],
          [77.509, 28.479],
          [77.496, 28.478],
          [77.498, 28.47],
        ],
      ],
    },
    parcelAreaSqFt: 4356000,
    address: {
      line1: 'Sector 27, Near Pari Chowk',
      locality: 'Greater Noida West',
      city: 'Greater Noida',
      state: 'Uttar Pradesh',
      pincode: '201308',
      country: 'India',
    },
    amenities: [
      '9-Hole Signature Golf Course',
      'Sports Arena by Prakash Padukone Academy',
      '4 Luxury Clubhouses',
      'Heated Indoor Pool',
      'Organic Farming Zone',
    ],
    unitConfigurations: [
      {
        name: '3 BHK Golf Villa',
        minAreaSqFt: 2359,
        maxAreaSqFt: 2800,
        minPrice: 25000000,
        maxPrice: 32000000,
        carpetAreaSqFt: 1850,
        superBuiltUpAreaSqFt: 2500,
        bedrooms: 3,
        bathrooms: 4,
        availableUnits: 45,
      },
      {
        name: '4 BHK President Villa',
        minAreaSqFt: 4690,
        maxAreaSqFt: 6100,
        minPrice: 52000000,
        maxPrice: 85000000,
        carpetAreaSqFt: 3900,
        superBuiltUpAreaSqFt: 5400,
        bedrooms: 4,
        bathrooms: 5,
        availableUnits: 18,
      },
    ],
    floorPlans: [
      {
        configurationName: '3 BHK Golf Villa Cutaway',
        superBuiltUpAreaSqFt: 2500,
        carpetAreaSqFt: 1850,
        bedrooms: 3,
        bathrooms: 4,
        floorPlanImage: MEDIA_CATALOG.floorPlans[2],
        startingPrice: 25000000,
        description: 'Triplex villa with private plunge pool and green lawn.',
      },
    ],
    milestones: [
      {
        title: 'Villas Superstructure Framing',
        description: 'Phase 1 villa structures cast and finishing underway.',
        targetDate: new Date('2025-06-30'),
        completionDate: new Date('2025-05-15'),
        status: 'completed',
        order: 1,
      },
      {
        title: 'Clubhouse & Golf Course Landscaping',
        description: 'Greens turfing and clubhouse interiors in progress.',
        targetDate: new Date('2026-03-31'),
        status: 'in_progress',
        order: 2,
      },
    ],
    bankPartners: [
      {
        name: 'ICICI Bank',
        logoUrl: MEDIA_CATALOG.bankLogos.icici,
        maxLoanPercentage: 80,
        startingRoi: 8.45,
        preApproved: true,
        contactPerson: 'Deepak Sharma',
        contactPhone: '+919811099887',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[0], caption: 'Golf View Villa Cluster', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Villa Open Concept Living', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[0], caption: 'Resort Pool and Sun Loungers', order: 3, tag: 'amenities' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[2],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[2],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[1],
    viewsCount: 9400,
    inquiriesCount: 160,
    siteVisitsCount: 52,
    rating: 4.7,
    reviewCount: 22,
    isFeatured: true,
  },

  // 4. Sobha Palm Meadows (Bengaluru)
  {
    name: 'Sobha Palm Meadows',
    slug: 'sobha-palm-meadows',
    builderSlug: 'sobha-developers-ltd',
    description:
      'Sobha Palm Meadows in Whitefield, Bangalore is the benchmark for classic luxury gated villas in South India. Victorian architectural aesthetics, lush canopy trees, 50,000 sq.ft clubhouse, and ultra-high security community living.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2022-09-30'),
    reraNumber: 'PRM/KA/RERA/1251/446/PR/171015/000412',
    reraDetails: {
      reraNumber: 'PRM/KA/RERA/1251/446/PR/171015/000412',
      reraState: 'Karnataka',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.karnataka.gov.in',
    },
    totalUnits: 380,
    availableUnits: 11,
    priceRange: { min: 45000000, max: 120000000 },
    location: { type: 'Point', coordinates: [77.7499, 12.9698] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [77.745, 12.965],
          [77.755, 12.965],
          [77.756, 12.975],
          [77.744, 12.974],
          [77.745, 12.965],
        ],
      ],
    },
    parcelAreaSqFt: 2178000,
    address: {
      line1: 'Ramagondanahalli, Varthur Main Road',
      locality: 'Whitefield',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560066',
      country: 'India',
    },
    amenities: [
      '50,000 sq.ft Club Meadows',
      'Olympic-sized Swimming Pool',
      '3 Tennis Courts',
      'Squash & Badminton Arena',
      'Lush 40-Acre Tree Canopy',
    ],
    unitConfigurations: [
      {
        name: '4 BHK Victorian Villa',
        minAreaSqFt: 3800,
        maxAreaSqFt: 4500,
        minPrice: 45000000,
        maxPrice: 65000000,
        carpetAreaSqFt: 3100,
        superBuiltUpAreaSqFt: 4100,
        bedrooms: 4,
        bathrooms: 5,
        availableUnits: 7,
      },
    ],
    floorPlans: [
      {
        configurationName: '4 BHK Victorian Villa Layout',
        superBuiltUpAreaSqFt: 4100,
        carpetAreaSqFt: 3100,
        bedrooms: 4,
        bathrooms: 5,
        floorPlanImage: MEDIA_CATALOG.floorPlans[2],
        startingPrice: 45000000,
        description: 'Sprawling colonial villa with private wrap-around garden.',
      },
    ],
    milestones: [],
    bankPartners: [
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 80,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Manoj Kumar',
        contactPhone: '+918022334455',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[5], caption: 'Gated Colonial Estate Facade', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[2], caption: 'Warm Timber Flooring Living', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[3], caption: 'Manicured Central Parkways', order: 3, tag: 'amenities' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[3],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[0],
    viewsCount: 16800,
    inquiriesCount: 240,
    siteVisitsCount: 95,
    rating: 4.9,
    reviewCount: 38,
    isFeatured: true,
  },

  // 5. Lodha World Towers (Mumbai)
  {
    name: 'The World Towers by Lodha',
    slug: 'the-world-towers-by-lodha',
    builderSlug: 'lodha-luxury-group',
    description:
      'The World Towers is Mumbai’s most iconic skyscraper development, sculpted by Pei Cobb Freed & Partners. Featuring World One, World View, and World Crest rising 117 storeys overlooking the Arabian Sea in Upper Worli.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2023-03-31'),
    reraNumber: 'P51900008345',
    reraDetails: {
      reraNumber: 'P51900008345',
      reraState: 'Maharashtra',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://maharera.mahaonline.gov.in',
    },
    totalUnits: 580,
    availableUnits: 19,
    priceRange: { min: 120000000, max: 450000000 },
    location: { type: 'Point', coordinates: [72.8258, 18.9986] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [72.822, 18.995],
          [72.829, 18.995],
          [72.83, 19.002],
          [72.821, 19.001],
          [72.822, 18.995],
        ],
      ],
    },
    parcelAreaSqFt: 750000,
    address: {
      line1: 'Lodha Place, Senapati Bapat Marg, Lower Parel',
      locality: 'Upper Worli',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400013',
      country: 'India',
    },
    amenities: [
      'Six Senses Spa & Wellness Center',
      'Private Observatory Deck on 76th Floor',
      'Armani/Casa Designed Sky Lounges',
      'Indoor Cricket Pitch & Athletic Track',
      'Private Dining by Masterchefs',
    ],
    unitConfigurations: [
      {
        name: '3 BHK Sea Suite',
        minAreaSqFt: 2150,
        maxAreaSqFt: 2600,
        minPrice: 120000000,
        maxPrice: 160000000,
        carpetAreaSqFt: 1680,
        superBuiltUpAreaSqFt: 2350,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 9,
      },
      {
        name: '4 BHK World Residence',
        minAreaSqFt: 3400,
        maxAreaSqFt: 4200,
        minPrice: 220000000,
        maxPrice: 320000000,
        carpetAreaSqFt: 2650,
        superBuiltUpAreaSqFt: 3700,
        bedrooms: 4,
        bathrooms: 5,
        availableUnits: 6,
      },
    ],
    floorPlans: [
      {
        configurationName: '4 BHK World Residence Plan',
        superBuiltUpAreaSqFt: 3700,
        carpetAreaSqFt: 2650,
        bedrooms: 4,
        bathrooms: 5,
        floorPlanImage: MEDIA_CATALOG.floorPlans[3],
        startingPrice: 220000000,
        description: 'Curved glass facade living room looking out to the Arabian Sea.',
      },
    ],
    milestones: [],
    bankPartners: [
      {
        name: 'HDFC Wealth',
        logoUrl: MEDIA_CATALOG.bankLogos.hdfc,
        maxLoanPercentage: 75,
        startingRoi: 8.35,
        preApproved: true,
        contactPerson: 'Vikram Joshi',
        contactPhone: '+912266778899',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'The World Towers Curvilinear Skyline', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[3], caption: 'Armani/Casa Designed Interior', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[4], caption: 'Breathtaking 80th Floor Arabian Sea Sunset', order: 3, tag: 'amenities' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[4],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[3],
    viewsCount: 31200,
    inquiriesCount: 290,
    siteVisitsCount: 110,
    rating: 4.9,
    reviewCount: 52,
    isFeatured: true,
  },

  // 6. Aparna CyberLife (Hyderabad)
  {
    name: 'Aparna CyberLife',
    slug: 'aparna-cyberlife',
    builderSlug: 'aparna-constructions-estates',
    description:
      'Aparna CyberLife in Nallagandla (Gachibowli extension) provides 3BHK luxury flats nestled beside pristine lakes and nature parks. Immediate connectivity to Financial District and HITEC City tech parks.',
    projectType: 'residential',
    status: 'ready_to_move',
    possessionDate: new Date('2023-05-31'),
    reraNumber: 'P02400001890',
    reraDetails: {
      reraNumber: 'P02400001890',
      reraState: 'Telangana',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.telangana.gov.in',
    },
    totalUnits: 980,
    availableUnits: 32,
    priceRange: { min: 11500000, max: 21000000 },
    location: { type: 'Point', coordinates: [78.3075, 17.4812] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.304, 17.478],
          [78.311, 17.478],
          [78.312, 17.485],
          [78.303, 17.484],
          [78.304, 17.478],
        ],
      ],
    },
    parcelAreaSqFt: 650000,
    address: {
      line1: 'Near Nallagandla Flyover, Gachibowli Extension',
      locality: 'Nallagandla',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500019',
      country: 'India',
    },
    amenities: [
      '30,000 sq.ft Modern Clubhouse',
      'Swimming Pool with Kids Splash Deck',
      'Supermarket & Pharmacy inside Campus',
      'Cricket Practice Net',
      'EV Charging Points in Basement',
    ],
    unitConfigurations: [
      {
        name: '3 BHK Comfort',
        minAreaSqFt: 1685,
        maxAreaSqFt: 1985,
        minPrice: 11500000,
        maxPrice: 15500000,
        carpetAreaSqFt: 1250,
        superBuiltUpAreaSqFt: 1750,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 18,
      },
      {
        name: '3 BHK Premium Lakeview',
        minAreaSqFt: 2125,
        maxAreaSqFt: 2310,
        minPrice: 16500000,
        maxPrice: 21000000,
        carpetAreaSqFt: 1620,
        superBuiltUpAreaSqFt: 2200,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 14,
      },
    ],
    floorPlans: [
      {
        configurationName: '3 BHK Lakeview Floor Plan',
        superBuiltUpAreaSqFt: 2200,
        carpetAreaSqFt: 1620,
        bedrooms: 3,
        bathrooms: 3,
        floorPlanImage: MEDIA_CATALOG.floorPlans[1],
        startingPrice: 16500000,
        description: 'Corner flat featuring double balcony with unhindered lake view.',
      },
    ],
    milestones: [],
    bankPartners: [
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 85,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Raghavendra Rao',
        contactPhone: '+919849123456',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[7], caption: 'CyberLife Gated Campus Overview', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Living Room with Lake Breeze', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[1], caption: 'Fully Equipped Gym & Yoga Studio', order: 3, tag: 'amenities' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[2],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[0],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[0],
    viewsCount: 11200,
    inquiriesCount: 210,
    siteVisitsCount: 88,
    rating: 4.7,
    reviewCount: 34,
    isFeatured: false,
  },

  // 7. CyberOne Tech Park (Commercial Grade-A, Navi Mumbai)
  {
    name: 'CyberOne Tech Park',
    slug: 'cyberone-tech-park',
    builderSlug: 'godrej-properties-ltd',
    description:
      'CyberOne Tech Park is an IGBC Gold certified commercial tower in Vashi, Navi Mumbai offering Grade-A corporate offices, high-speed elevators, double-glazed soundproof glass facade, and rooftop networking café.',
    projectType: 'commercial',
    status: 'ready_to_move',
    possessionDate: new Date('2023-01-15'),
    reraNumber: 'P51700019230',
    reraDetails: {
      reraNumber: 'P51700019230',
      reraState: 'Maharashtra',
      reraValidTill: new Date('2029-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://maharera.mahaonline.gov.in',
    },
    totalUnits: 120,
    availableUnits: 18,
    priceRange: { min: 22000000, max: 140000000 },
    location: { type: 'Point', coordinates: [73.0012, 19.0745] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [72.998, 19.071],
          [73.005, 19.071],
          [73.006, 19.078],
          [72.997, 19.077],
          [72.998, 19.071],
        ],
      ],
    },
    parcelAreaSqFt: 450000,
    address: {
      line1: 'Sector 30A, Near Vashi Railway Station',
      locality: 'Vashi',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      pincode: '400703',
      country: 'India',
    },
    amenities: [
      'High Speed Destination Control Elevators',
      '100% DG Power Backup',
      'Double Glazed Acoustic Facade',
      'Multi-cuisine Food Court & Executive Lounge',
      'EV Fleet Charging Hub',
    ],
    unitConfigurations: [
      {
        name: 'Corporate IT Suite',
        minAreaSqFt: 1500,
        maxAreaSqFt: 4500,
        minPrice: 22000000,
        maxPrice: 65000000,
        carpetAreaSqFt: 1100,
        superBuiltUpAreaSqFt: 1650,
        bedrooms: 0,
        bathrooms: 2,
        availableUnits: 12,
      },
      {
        name: 'Full Floor Plate (Grade A)',
        minAreaSqFt: 9500,
        maxAreaSqFt: 12000,
        minPrice: 110000000,
        maxPrice: 140000000,
        carpetAreaSqFt: 7200,
        superBuiltUpAreaSqFt: 10500,
        bedrooms: 0,
        bathrooms: 6,
        availableUnits: 4,
      },
    ],
    floorPlans: [],
    milestones: [],
    bankPartners: [
      {
        name: 'HDFC Corporate Banking',
        logoUrl: MEDIA_CATALOG.bankLogos.hdfc,
        maxLoanPercentage: 70,
        startingRoi: 8.9,
        preApproved: true,
        contactPerson: 'Sameer Sen',
        contactPhone: '+912244556677',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.commercial[2], caption: 'CyberOne Tower Glazed Elevation', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.commercial[0], caption: 'Plug & Play Modern Work Floor', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.commercial[1], caption: 'Executive Boardroom', order: 3, tag: 'interior' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[3],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[1],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[3],
    viewsCount: 8200,
    inquiriesCount: 140,
    siteVisitsCount: 42,
    rating: 4.8,
    reviewCount: 19,
    isFeatured: false,
  },

  // 8. Brigade Gateway Mixed-Use Enclave (Bengaluru)
  {
    name: 'Brigade Gateway Enclave',
    slug: 'brigade-gateway-enclave',
    builderSlug: 'prestige-estates-projects',
    description:
      'Brigade Gateway is a 40-acre integrated lifestyle enclave featuring Orion Mall, World Trade Center Bangalore, Columbia Asia Hospital, Sheraton Grand Hotel, and ultra-luxury residential towers surrounded by a man-made lake.',
    projectType: 'mixed',
    status: 'ready_to_move',
    possessionDate: new Date('2022-12-31'),
    reraNumber: 'PRM/KA/RERA/1251/309/PR/170918/000210',
    reraDetails: {
      reraNumber: 'PRM/KA/RERA/1251/309/PR/170918/000210',
      reraState: 'Karnataka',
      reraValidTill: new Date('2028-12-31'),
      reraApproved: true,
      reraRegistrationUrl: 'https://rera.karnataka.gov.in',
    },
    totalUnits: 1250,
    availableUnits: 22,
    priceRange: { min: 21000000, max: 62000000 },
    location: { type: 'Point', coordinates: [77.5555, 13.0115] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [77.551, 13.008],
          [77.56, 13.008],
          [77.561, 13.016],
          [77.55, 13.015],
          [77.551, 13.008],
        ],
      ],
    },
    parcelAreaSqFt: 1742400,
    address: {
      line1: '26/1 Dr Rajkumar Road, Malleswaram-Rajajinagar',
      locality: 'Rajajinagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560055',
      country: 'India',
    },
    amenities: [
      'Direct Skybridge Access to Orion Mall',
      'Adjacent to World Trade Center',
      'Private Lake & Promenade',
      'Sheraton Grand Lifestyle Privileges',
      'Metro Station 200m Walk',
    ],
    unitConfigurations: [
      {
        name: '3 BHK Gateway Suite',
        minAreaSqFt: 1950,
        maxAreaSqFt: 2250,
        minPrice: 21000000,
        maxPrice: 28000000,
        carpetAreaSqFt: 1480,
        superBuiltUpAreaSqFt: 2050,
        bedrooms: 3,
        bathrooms: 3,
        availableUnits: 14,
      },
      {
        name: '4 BHK Sky Villa',
        minAreaSqFt: 3100,
        maxAreaSqFt: 3800,
        minPrice: 42000000,
        maxPrice: 62000000,
        carpetAreaSqFt: 2450,
        superBuiltUpAreaSqFt: 3400,
        bedrooms: 4,
        bathrooms: 4,
        availableUnits: 8,
      },
    ],
    floorPlans: [
      {
        configurationName: '3 BHK Gateway Suite Plan',
        superBuiltUpAreaSqFt: 2050,
        carpetAreaSqFt: 1480,
        bedrooms: 3,
        bathrooms: 3,
        floorPlanImage: MEDIA_CATALOG.floorPlans[1],
        startingPrice: 21000000,
        description: 'Overlooking Orion Lake with spacious Italian kitchen.',
      },
    ],
    milestones: [],
    bankPartners: [
      {
        name: 'State Bank of India',
        logoUrl: MEDIA_CATALOG.bankLogos.sbi,
        maxLoanPercentage: 80,
        startingRoi: 8.4,
        preApproved: true,
        contactPerson: 'Anand Murthy',
        contactPhone: '+918023456789',
      },
    ],
    documents: [],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Gateway Mixed-Use Towers', order: 1, tag: 'exterior' },
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Designer High Floor Lounge', order: 2, tag: 'interior' },
      { url: MEDIA_CATALOG.amenities[0], caption: 'Infinity Edge Pool overlooking Lake', order: 3, tag: 'amenities' },
    ],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    videoWalkthroughUrl: MEDIA_CATALOG.videos[0],
    masterPlanUrl: MEDIA_CATALOG.floorPlans[0],
    viewsCount: 19800,
    inquiriesCount: 310,
    siteVisitsCount: 112,
    rating: 4.8,
    reviewCount: 42,
    isFeatured: true,
  },
];

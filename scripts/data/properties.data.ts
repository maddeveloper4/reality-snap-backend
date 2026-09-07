import { MEDIA_CATALOG } from './media-catalog';
import { generateMockProperties } from './mock-property-generator';

export interface IPropertyData {
  title: string;
  slug: string;
  description: string;
  price: number;
  listingType: 'sale' | 'rent' | 'lease';
  propertyType:
    | 'apartment'
    | 'villa'
    | 'plot'
    | 'commercial'
    | 'office'
    | 'land'
    | 'house'
    | 'independent_house'
    | 'penthouse'
    | 'studio'
    | 'shop'
    | 'warehouse'
    | 'residential_plot'
    | 'commercial_plot'
    | 'agricultural_land'
    | 'residential'
    | 'factory'
    | 'industrial_plot'
    | 'cold_storage'
    | 'hotel_resort'
    | 'serviced_apartment'
    | 'builder_floor';
  propertySubType?: string;
  status: 'available' | 'sold' | 'rented' | 'pending' | 'in-auction';
  listingTier: 'basic' | 'featured' | 'premium';
  address: {
    line1: string;
    locality: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  parcelPolygon?: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  parcelAreaSqFt?: number;
  features: {
    bedrooms?: number;
    bathrooms?: number;
    balconies?: number;
    areaSqFt: number;
    furnishing?: 'unfurnished' | 'semi-furnished' | 'fully-furnished' | 'furnished';
    parking?: number;
    floorNumber?: number;
    totalFloors?: number;
    facing?: string;
    age?: string;
    possessionStatus?: string;
  };
  amenities: string[];
  media: Array<{
    url: string;
    caption: string;
    order: number;
  }>;
  videoUrl?: string;
  videoUrls?: string[];
  virtualTourUrl?: string;
  ownerEmail: string; // Associated User email
  projectSlug?: string; // Associated Project
  reraNumber?: string;
  views: number;
  isVerified: boolean;
  isFeatured: boolean;
}

const FLAGSHIP_PROPERTIES_DATA: IPropertyData[] = [
  // ============================================================================
  // RESIDENTIAL / SALE
  // ============================================================================

  // 1. Luxurious Serenity Villa (Mega Hills, Madhapur, Hyderabad - ₹3.75 Cr)
  {
    title: 'Luxurious Serenity Villa',
    slug: 'luxurious-serenity-villa-mega-hills-madhapur',
    description:
      'Exquisite 4BHK architectural masterpiece in the serene enclaves of Mega Hills, Madhapur. Featuring double-height ceilings, imported Italian marble flooring, landscaped private courtyard garden, private plunge pool, and smart home automation.',
    price: 37500000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Gated Community Villa',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Plot 12, Serenity Enclave, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3885, 17.4485] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.3882, 17.4482],
          [78.3889, 17.4482],
          [78.3889, 17.4488],
          [78.3882, 17.4488],
          [78.3882, 17.4482],
        ],
      ],
    },
    parcelAreaSqFt: 3800,
    features: {
      bedrooms: 4,
      bathrooms: 4,
      balconies: 2,
      areaSqFt: 3800,
      furnishing: 'fully-furnished',
      parking: 2,
      totalFloors: 3,
      facing: 'East',
      age: '0-1 Years',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Private Swimming Pool',
      'Clubhouse Access',
      '24/7 Security & CCTV',
      'Landscaped Garden',
      'Smart Home Automation',
      '100% Power Backup',
      'EV Charging Point',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[0], caption: 'Villa Exterior & Private Pool', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Double-Height Living Room', order: 1 },
      { url: MEDIA_CATALOG.kitchens[0], caption: 'Italian Marble Modular Kitchen', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[0], caption: 'Master Suite with Balcony', order: 3 },
      { url: MEDIA_CATALOG.bathrooms[0], caption: 'Spa-style Bathroom Suite', order: 4 },
    ],
    videoUrl: MEDIA_CATALOG.videos[0],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    ownerEmail: 'neha.sharma@mailinator.com',
    reraNumber: 'P02400004912',
    views: 4520,
    isVerified: true,
    isFeatured: true,
  },

  // 2. Metropolitan Haven (Mega Hills, Madhapur, Hyderabad - ₹3.75 Cr)
  {
    title: 'Metropolitan Haven',
    slug: 'metropolitan-haven-mega-hills-madhapur',
    description:
      'Sophisticated urban sanctuary nestled in Mega Hills, Madhapur. Boasting sleek Scandinavian-inspired aesthetics, expansive living areas, sunlit master quarters, acoustic double-glazed windows, and access to premium lifestyle amenities.',
    price: 37500000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Luxury High-Rise Residence',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Tower A, Floor 14, Metropolitan Haven, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3892, 17.4491] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.3889, 17.4488],
          [78.3896, 17.4488],
          [78.3896, 17.4495],
          [78.3889, 17.4495],
          [78.3889, 17.4488],
        ],
      ],
    },
    parcelAreaSqFt: 2650,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 2650,
      furnishing: 'semi-furnished',
      parking: 2,
      floorNumber: 14,
      totalFloors: 28,
      facing: 'North-East',
      age: 'Under 1 Year',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Infinity Edge Pool',
      'Modern Fitness Center',
      'Sky Lounge & Deck',
      'High-Speed Elevators',
      'Children Play Zone',
      '24/7 Security Guard',
      'Covered Basement Parking',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Metropolitan Haven Skyline Tower', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Scandinavian Open Living', order: 1 },
      { url: MEDIA_CATALOG.kitchens[1], caption: 'Matte Finish German Kitchen', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[1], caption: 'King Sized Master Suite', order: 3 },
    ],
    videoUrl: MEDIA_CATALOG.videos[1],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    ownerEmail: 'neha.sharma@mailinator.com',
    reraNumber: 'P02400005118',
    views: 6810,
    isVerified: true,
    isFeatured: true,
  },

  // 3. Rustic Retreat Cottage (Mega Hills, Madhapur, Hyderabad - ₹2.75 Cr)
  {
    title: 'Rustic Retreat Cottage',
    slug: 'rustic-retreat-cottage-mega-hills-madhapur',
    description:
      'Warm and inviting cottage-style villa featuring exposed brick aesthetics, timber-framed ceilings, private backyard organic garden, and cozy stone hearth in Mega Hills, Madhapur.',
    price: 27500000,
    listingType: 'sale',
    propertyType: 'house',
    propertySubType: 'Independent Cottage Villa',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Cottage 8, Lane 4, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3874, 17.4478] },
    parcelAreaSqFt: 2200,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 1,
      areaSqFt: 2200,
      furnishing: 'semi-furnished',
      parking: 2,
      totalFloors: 2,
      facing: 'East',
      age: '2 Years',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Private Lawn & Garden',
      'Gated Community Enclave',
      'Rainwater Harvesting',
      'Solar Rooftop Grid',
      'Pet Friendly Compound',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[6], caption: 'Cozy Brickwork Cottage Exterior', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[2], caption: 'Rustic Living Lounge', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[2], caption: 'Serene Minimalist Bedroom', order: 2 },
    ],
    videoUrl: MEDIA_CATALOG.videos[2],
    ownerEmail: 'owner@mailinator.com',
    reraNumber: 'P02400003882',
    views: 3120,
    isVerified: true,
    isFeatured: false,
  },

  // 4. Charming Villa in the Mega Hills (Mega Hills, Madhapur, Hyderabad - ₹3.75 Cr)
  {
    title: 'Charming Villa in the Mega Hills',
    slug: 'charming-villa-in-the-mega-hills',
    description:
      'Impeccably maintained 4BHK triplex villa with expansive terraces, private lift provision, landscaped perimeter, and designer Italian fittings in premier Mega Hills.',
    price: 37500000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Independent Luxury Villa',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Villa 19, Boulevard Avenue, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3898, 17.448] },
    parcelAreaSqFt: 3500,
    features: {
      bedrooms: 4,
      bathrooms: 4,
      balconies: 2,
      areaSqFt: 3500,
      furnishing: 'fully-furnished',
      parking: 2,
      totalFloors: 3,
      facing: 'North',
      age: 'Under 1 Year',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Private Terrace Garden',
      'Clubhouse & Gym',
      '24/7 Security & Guard',
      'EV Charging Ready',
      'CCTV Surveillance',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[1], caption: 'Charming Villa Architecture', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[3], caption: 'Designer Lounge', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[0], caption: 'Spacious Master Quarters', order: 2 },
    ],
    videoUrl: MEDIA_CATALOG.videos[3],
    ownerEmail: 'jason.shaw@mailinator.com',
    reraNumber: 'P02400004990',
    views: 4180,
    isVerified: true,
    isFeatured: true,
  },

  // 5. Seaside Serenity Villa (Mega Hills, Madhapur, Hyderabad - ₹3.75 Cr)
  {
    title: 'Seaside Serenity Villa',
    slug: 'seaside-serenity-villa-mega-hills',
    description:
      'Resort-inspired Mediterranean villa featuring an infinity pool, blue-stone water fixtures, floor-to-ceiling glass fenestration, and tranquil landscaped surroundings.',
    price: 37500000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Resort-Style Luxury Villa',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Estate 5, Palm Vista, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3879, 17.4496] },
    parcelAreaSqFt: 4200,
    features: {
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      areaSqFt: 4200,
      furnishing: 'fully-furnished',
      parking: 3,
      totalFloors: 3,
      facing: 'East',
      age: 'New Launch',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Infinity Pool & Deck',
      'Private Jacuzzi Suite',
      'Home Theater Room',
      'Zen Rock Garden',
      'Solar Rooftop',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[3], caption: 'Mediterranean Waterfront Style Facade', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Double Height Glass Atrium', order: 1 },
      { url: MEDIA_CATALOG.bathrooms[0], caption: 'Spa Bathroom Suite', order: 2 },
    ],
    videoUrl: MEDIA_CATALOG.videos[4],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    ownerEmail: 'neha.sharma@mailinator.com',
    reraNumber: 'P02400005820',
    views: 7920,
    isVerified: true,
    isFeatured: true,
  },

  // 6. Palm Residency Project (Mega Hills, Madhapur, Hyderabad - ₹3.75 Cr)
  {
    title: 'Palm Residency Project',
    slug: 'palm-residency-project-mega-hills',
    description:
      'Gated residential development featuring sprawling high-rise luxury units, Olympic swimming pool, landscaped jogging tracks, and multi-tier security in Mega Hills.',
    price: 37500000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Gated Community High-Rise',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Tower B, Palm Residency, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3888, 17.4475] },
    parcelAreaSqFt: 2800,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 2800,
      furnishing: 'semi-furnished',
      parking: 2,
      floorNumber: 18,
      totalFloors: 32,
      facing: 'East',
      age: 'Under Construction',
      possessionStatus: 'Possession Dec 2026',
    },
    amenities: [
      'Olympic Size Pool',
      'Squash & Badminton Courts',
      'Grand 40,000 sq.ft Clubhouse',
      'EV Charging Stations',
      'Creche & Kids Play Area',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Palm Residency High-Rise Tower', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[4], caption: 'Open Living & Balcony', order: 1 },
      { url: MEDIA_CATALOG.kitchens[2], caption: 'Gourmet Kitchen Island', order: 2 },
    ],
    ownerEmail: 'builder@mailinator.com',
    reraNumber: 'P02400005432',
    views: 5200,
    isVerified: true,
    isFeatured: true,
  },

  // 7. Serenity Towers (Mega Hills, Madhapur, Hyderabad)
  {
    title: 'Serenity Towers',
    slug: 'serenity-towers-mega-hills-madhapur',
    description:
      'Ultra-contemporary 3BHK residences at Serenity Towers, Mega Hills. Offering sweeping panoramic city views, imported fixtures, temperature-controlled indoor pool, and world-class club amenities.',
    price: 35000000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Multistorey Luxury Apartment',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Tower 2, Floor 22, Serenity Towers, Mega Hills',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3883, 17.4489] },
    parcelAreaSqFt: 2500,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 2500,
      furnishing: 'semi-furnished',
      parking: 2,
      floorNumber: 22,
      totalFloors: 30,
      facing: 'North-East',
      age: 'Ready to Move',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Infinity Skyline Pool',
      'World-Class Gymnasium',
      'Tennis Courts',
      'Yoga & Meditation Deck',
      '24/7 Concierge Service',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[4], caption: 'Serenity Towers Exterior Facade', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Living Lounge & Panorama View', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[1], caption: 'Master Bedroom with Balcony', order: 2 },
    ],
    ownerEmail: 'shobha.builder@mailinator.com',
    reraNumber: 'P02400005781',
    views: 4890,
    isVerified: true,
    isFeatured: true,
  },

  // 8. Metropolitan Haven 3 BHK Apartment (Financial District / HITEC City, Hyderabad)
  {
    title: 'Metropolitan Haven 3 BHK Apartment',
    slug: 'metropolitan-haven-3-bhk-apartment-financial-district',
    description:
      'Grade-A 3 BHK luxury apartment conveniently located close to HITEC City & Financial District. Seamless connectivity to corporate tech parks, Continental Hospital, and international schools.',
    price: 32000000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'High Floor Condominium',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Tower 5, Floor 16, Financial District Corridor',
      locality: 'HITEC City',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500032',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3512, 17.4205] },
    parcelAreaSqFt: 2450,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 2450,
      furnishing: 'fully-furnished',
      parking: 2,
      floorNumber: 16,
      totalFloors: 35,
      facing: 'East',
      age: '1 Year',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Clubhouse with Indoor Sports',
      'Rooftop Swimming Pool',
      'High-Speed Elevators',
      '24/7 Security & Access Control',
      'EV Charger Bay',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Tower Exterior', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[4], caption: 'Designer Penthouse Space', order: 1 },
      { url: MEDIA_CATALOG.kitchens[3], caption: 'Modular German Kitchen', order: 2 },
    ],
    ownerEmail: 'neha.sharma@mailinator.com',
    reraNumber: 'P02400004655',
    views: 6120,
    isVerified: true,
    isFeatured: true,
  },

  // 9. Premium Residential Plot (Shankarpally, Hyderabad - ₹51 Lakhs)
  {
    title: 'Premium Residential Plot',
    slug: 'premium-residential-plot-shankarpally',
    description:
      'Clear title HMDA and RERA approved 300 sq.yards residential villa plot inside a secured gated layout in Shankarpally. Wide 40ft blacktop roads, underground cabling, avenue plantation, and water connections ready.',
    price: 5100000,
    listingType: 'sale',
    propertyType: 'plot',
    propertySubType: 'HMDA & RERA Approved Gated Plot',
    status: 'available',
    listingTier: 'basic',
    address: {
      line1: 'Plot No. 84, Green Acres Layout',
      locality: 'Shankarpally',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '501203',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.1325, 17.4522] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.132, 17.4518],
          [78.133, 17.4518],
          [78.133, 17.4526],
          [78.132, 17.4526],
          [78.132, 17.4518],
        ],
      ],
    },
    parcelAreaSqFt: 2700,
    features: {
      areaSqFt: 2700,
      facing: 'East',
      possessionStatus: 'Immediate Registration',
    },
    amenities: [
      'Gated Layout with Compound Wall',
      '40 Feet CC Roads',
      'Underground Drainage & Electricity',
      'Avenue Plantation & Park',
      '24/7 Security Gate',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[7], caption: 'Gated Villa Plot Layout', order: 0 },
      { url: MEDIA_CATALOG.floorPlans[0], caption: 'Plot Master Schematic', order: 1 },
    ],
    ownerEmail: 'david.murphy@mailinator.com',
    reraNumber: 'P02400006201',
    views: 3940,
    isVerified: true,
    isFeatured: false,
  },

  // ============================================================================
  // RENTAL PROPERTIES
  // ============================================================================

  // 10. Modern 2 BHK Flat in Gachibowli for Rent (₹45,000/month)
  {
    title: 'Modern 2 BHK Flat in Gachibowli for Rent',
    slug: 'modern-2-bhk-flat-gachibowli-for-rent',
    description:
      'Spacious semi-furnished 2 BHK apartment for rent in Gachibowli with modular kitchen, wardrobes, LED lighting, piped gas, and reserved covered parking.',
    price: 45000,
    listingType: 'rent',
    propertyType: 'apartment',
    propertySubType: 'Gated Society Flat',
    status: 'available',
    listingTier: 'basic',
    address: {
      line1: 'Flat 504, Emerald Heights, Telecom Nagar',
      locality: 'Gachibowli',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500032',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3615, 17.4428] },
    parcelAreaSqFt: 1350,
    features: {
      bedrooms: 2,
      bathrooms: 2,
      balconies: 1,
      areaSqFt: 1350,
      furnishing: 'semi-furnished',
      parking: 1,
      floorNumber: 5,
      totalFloors: 12,
      facing: 'East',
      age: '2 Years',
      possessionStatus: 'Immediate',
    },
    amenities: [
      'Gymnasium & Clubhouse',
      'Swimming Pool',
      'Power Backup',
      '24/7 Security & Intercom',
      'Covered Car Parking',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Spacious Living Room', order: 0 },
      { url: MEDIA_CATALOG.kitchens[1], caption: 'Modular Kitchen with Chimney', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[3], caption: 'Master Bedroom with Wardrobe', order: 2 },
    ],
    ownerEmail: 'gaurav.kumar@mailinator.com',
    views: 4210,
    isVerified: true,
    isFeatured: false,
  },

  // 11. Commercial Office Space in HITEC City (₹1.20 Lakh/month)
  {
    title: 'Commercial Office Space in HITEC City',
    slug: 'commercial-office-space-hitec-city-for-rent',
    description:
      'Fully furnished plug-and-play Grade-A commercial office space in HITEC City. Equipped with 40 workstations, 2 executive cabins, 1 conference room, server room, and cafeteria pantry.',
    price: 120000,
    listingType: 'rent',
    propertyType: 'commercial',
    propertySubType: 'Plug & Play Tech Office',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Unit 302, Cyber Tower Plaza, Phase 2',
      locality: 'HITEC City',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3785, 17.4475] },
    parcelAreaSqFt: 2800,
    features: {
      areaSqFt: 2800,
      furnishing: 'fully-furnished',
      parking: 4,
      floorNumber: 3,
      totalFloors: 10,
      facing: 'North',
      possessionStatus: 'Immediate',
    },
    amenities: [
      '100% DG Power Backup',
      'Centralized VRV Air Conditioning',
      'High-Speed Fiber Internet Setup',
      'Biometric Access Control',
      'Cafeteria & Breakout Zone',
      '4 Reserved Car Parking Slots',
    ],
    media: [
      { url: MEDIA_CATALOG.commercial[0], caption: 'Open Office Workstations', order: 0 },
      { url: MEDIA_CATALOG.commercial[1], caption: 'Executive Conference Room', order: 1 },
      { url: MEDIA_CATALOG.commercial[2], caption: 'Reception & Tech Tower Exterior', order: 2 },
    ],
    ownerEmail: 'sanjay.kumar@mailinator.com',
    views: 5800,
    isVerified: true,
    isFeatured: true,
  },

  // 12. 3 BHK Villa in Kondapur for Rent (₹65,000/month)
  {
    title: '3 BHK Villa in Kondapur for Rent',
    slug: '3-bhk-villa-in-kondapur-for-rent',
    description:
      'Sprawling independent 3 BHK duplex villa inside a tranquil gated community in Kondapur. Fully furnished with premium wooden flooring, private terrace, solar water heater, and landscaped garden.',
    price: 65000,
    listingType: 'rent',
    propertyType: 'villa',
    propertySubType: 'Gated Community Duplex Villa',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Villa 28, Palm Springs Enclave, Botanical Garden Road',
      locality: 'Kondapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500084',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3654, 17.4612] },
    parcelAreaSqFt: 2900,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 2900,
      furnishing: 'fully-furnished',
      parking: 2,
      totalFloors: 2,
      facing: 'East',
      age: '1 Year',
      possessionStatus: 'Immediate',
    },
    amenities: [
      'Gated Community Clubhouse',
      'Swimming Pool & Gym',
      'Private Lawn & Garden',
      '24/7 Security Guard Patrol',
      'Children Play Park',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[5], caption: 'Duplex Villa Exterior', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[2], caption: 'Warm Cozy Living Room', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[1], caption: 'Master Bedroom Suite', order: 2 },
    ],
    ownerEmail: 'gaurav.kumar@mailinator.com',
    views: 3750,
    isVerified: true,
    isFeatured: false,
  },

  // 13. Modern 2 BHK Flat in Gachibowli (₹42,000/month)
  {
    title: 'Modern 2 BHK Flat in Gachibowli',
    slug: 'modern-2-bhk-flat-gachibowli',
    description:
      'Well-ventilated contemporary 2 BHK apartment near DLF Cybercity Gachibowli. Features Italian tiles, granite kitchen platform, false ceiling, and 24-hour water supply.',
    price: 42000,
    listingType: 'rent',
    propertyType: 'apartment',
    propertySubType: 'Multi-Storey Apartment',
    status: 'available',
    listingTier: 'basic',
    address: {
      line1: 'Flat 302, Cyber Heights, Gachibowli',
      locality: 'Gachibowli',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500032',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3589, 17.4412] },
    parcelAreaSqFt: 1280,
    features: {
      bedrooms: 2,
      bathrooms: 2,
      balconies: 1,
      areaSqFt: 1280,
      furnishing: 'semi-furnished',
      parking: 1,
      floorNumber: 3,
      totalFloors: 8,
      facing: 'North-East',
      age: '3 Years',
      possessionStatus: 'Immediate',
    },
    amenities: [
      'Lift & Generator Backup',
      'Covered Parking',
      'CCTV in Common Areas',
      'Municipal Water Connection',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Living & Dining Hall', order: 0 },
      { url: MEDIA_CATALOG.bedrooms[3], caption: 'Comfortable Bedroom', order: 1 },
    ],
    ownerEmail: 'gaurav.kumar@mailinator.com',
    views: 2980,
    isVerified: true,
    isFeatured: false,
  },

  // ============================================================================
  // AUCTION PROPERTIES
  // ============================================================================

  // 14. 4BHK Villa (Kokapet, Hyderabad)
  {
    title: '4BHK Villa',
    slug: '4bhk-luxury-villa-auction-kokapet',
    description:
      'Bank Foreclosure Asset E-Auction: Sprawling 4BHK ultra-luxury gated community villa in Kokapet Neopolis corridor. Features 4,600 sq.ft built area, private swimming pool, home automation, and Italian marble floors.',
    price: 42000000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Bank Foreclosure Asset Villa',
    status: 'in-auction',
    listingTier: 'premium',
    address: {
      line1: 'Villa 7, Golden Neopolis Enclave',
      locality: 'Kokapet',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500075',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3345, 17.4089] },
    parcelAreaSqFt: 4600,
    features: {
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      areaSqFt: 4600,
      furnishing: 'fully-furnished',
      parking: 3,
      totalFloors: 3,
      facing: 'East',
      possessionStatus: 'Bank SARFAESI Handover',
    },
    amenities: [
      'SARFAESI Certified Clean Title',
      'Private Swimming Pool',
      'Grand Clubhouse Access',
      '24/7 Security Patrol',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[0], caption: '4BHK Kokapet Villa Exterior', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Double-Height Living Hall', order: 1 },
    ],
    ownerEmail: 'harry.nelson@mailinator.com',
    reraNumber: 'P02400006899',
    views: 8400,
    isVerified: true,
    isFeatured: true,
  },

  // 15. 2 BHK Apartment (Gachibowli, Hyderabad)
  {
    title: '2 BHK Apartment',
    slug: '2-bhk-apartment-auction-gachibowli',
    description:
      'Bank Foreclosure E-Auction: Prime 2 BHK high-rise apartment in Gachibowli. 1,450 sq.ft built area with clear legal title, covered parking, and prime rental yield potential.',
    price: 9500000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Institutional Distress Sale Flat',
    status: 'in-auction',
    listingTier: 'featured',
    address: {
      line1: 'Flat 708, Skyline Residency, Financial Road',
      locality: 'Gachibowli',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500032',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3541, 17.4398] },
    parcelAreaSqFt: 1450,
    features: {
      bedrooms: 2,
      bathrooms: 2,
      balconies: 1,
      areaSqFt: 1450,
      furnishing: 'semi-furnished',
      parking: 1,
      floorNumber: 7,
      totalFloors: 14,
      facing: 'North-East',
      possessionStatus: 'SARFAESI Clean Possession',
    },
    amenities: [
      'SARFAESI Clear Title',
      'Gym & Swimming Pool',
      'Covered Stilt Parking',
      '100% Generator Backup',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Gachibowli High-Rise Building', order: 0 },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Apartment Interior View', order: 1 },
    ],
    ownerEmail: 'harry.nelson@mailinator.com',
    views: 5120,
    isVerified: true,
    isFeatured: true,
  },

  // 16. Residential Plot (Shankarpally, Hyderabad)
  {
    title: 'Residential Plot',
    slug: 'residential-plot-auction-shankarpally',
    description:
      'E-Auction Distress Land Parcel: Clear-title 400 sq.yards residential villa plot in Shankarpally. Free from encumbrances, DRT verified, ready for immediate registration and villa construction.',
    price: 4500000,
    listingType: 'sale',
    propertyType: 'plot',
    propertySubType: 'Institutional Land Auction Plot',
    status: 'in-auction',
    listingTier: 'basic',
    address: {
      line1: 'Plot No. 112, Green Meadow County',
      locality: 'Shankarpally',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '501203',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.1356, 17.4589] },
    parcelAreaSqFt: 3600,
    features: {
      areaSqFt: 3600,
      facing: 'North',
      possessionStatus: 'Immediate DRT Handover',
    },
    amenities: [
      'SARFAESI Clear Title',
      'HMDA Approved Layout Plan',
      '40ft Wide Blacktop Roads',
      'Underground Drainage',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[7], caption: 'Shankarpally Plot Site', order: 0 },
      { url: MEDIA_CATALOG.floorPlans[0], caption: 'Plot Dimension Blueprint', order: 1 },
    ],
    ownerEmail: 'harry.nelson@mailinator.com',
    views: 4320,
    isVerified: true,
    isFeatured: false,
  },
];

const generatedMockProperties = generateMockProperties();
const flagshipSlugSet = new Set(FLAGSHIP_PROPERTIES_DATA.map((p) => p.slug));
const uniqueGenerated = generatedMockProperties.filter((p) => !flagshipSlugSet.has(p.slug));

export const PROPERTIES_DATA: IPropertyData[] = [
  ...FLAGSHIP_PROPERTIES_DATA,
  ...uniqueGenerated,
];


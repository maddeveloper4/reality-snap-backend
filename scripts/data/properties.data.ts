import { MEDIA_CATALOG } from './media-catalog';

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
    | 'shop';
  propertySubType?: string;
  status: 'available' | 'sold' | 'rented' | 'pending';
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

export const PROPERTIES_DATA: IPropertyData[] = [
  // 1. Hyderabad - Financial District 3BHK Luxury High-Rise
  {
    title: 'Ultra-Luxury 3BHK High Floor Condo at Prestige High Fields',
    slug: 'ultra-luxury-3bhk-high-floor-condo-prestige-high-fields',
    description:
      'Impeccably designed 3BHK corner residence situated on the 36th floor offering unobstructed panoramic views of Hyderabad’s Financial District skyline. Features Italian marble flooring, false ceiling with ambient Philips Hue lighting, customized modular kitchen, and double balconies.',
    price: 24500000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Multistorey Apartment',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Tower 7, Floor 36, Prestige High Fields',
      locality: 'Financial District',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500032',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3498, 17.4168] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.3495, 17.4165],
          [78.3502, 17.4165],
          [78.3502, 17.4172],
          [78.3495, 17.4172],
          [78.3495, 17.4165],
        ],
      ],
    },
    parcelAreaSqFt: 1993,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 1993,
      furnishing: 'fully-furnished',
      parking: 2,
      floorNumber: 36,
      totalFloors: 42,
      facing: 'East',
      age: '0-1 year',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Clubhouse',
      'Infinity Pool',
      'Gymnasium',
      'Power Backup',
      '24/7 Security',
      'Lift',
      'Reserved Parking',
      'Vastu Compliant',
      'Intercom',
      'EV Charging Point',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Sunlit Living & Dining with Skyline View', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[0], caption: 'Master Suite with Hardwood Floors', order: 2 },
      { url: MEDIA_CATALOG.kitchens[0], caption: 'Italian Marble Island Kitchen', order: 3 },
      { url: MEDIA_CATALOG.bathrooms[0], caption: 'Spa Bathroom with Glass Cubicle', order: 4 },
      { url: MEDIA_CATALOG.amenities[4], caption: 'Balcony Sunset View', order: 5 },
      { url: MEDIA_CATALOG.exteriors[2], caption: 'Tower Exterior Elevation', order: 6 },
    ],
    videoUrl: MEDIA_CATALOG.videos[0],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    ownerEmail: 'agent@mailinator.com',
    projectSlug: 'prestige-high-fields',
    reraNumber: 'P02400000452',
    views: 4120,
    isVerified: true,
    isFeatured: true,
  },

  // 2. Hyderabad - Jubilee Hills Modern 5BHK Designer Villa
  {
    title: 'Architectural Masterpiece 5BHK Gated Villa with Private Pool',
    slug: 'architectural-masterpiece-5bhk-gated-villa-jubilee-hills',
    description:
      'A rare jewel in the heart of Jubilee Hills Road No 36. Sprawling over 6,800 sq.ft across 3 levels, featuring a temperature-controlled private infinity pool, elevator, double-height atrium living room, home theatre with Dolby Atmos, and smart home automation.',
    price: 165000000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Luxury Villa',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Road No 36, Near Peddamma Temple',
      locality: 'Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.4072, 17.4319] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.4065, 17.4312],
          [78.408, 17.4312],
          [78.408, 17.4326],
          [78.4065, 17.4326],
          [78.4065, 17.4312],
        ],
      ],
    },
    parcelAreaSqFt: 6800,
    features: {
      bedrooms: 5,
      bathrooms: 6,
      balconies: 4,
      areaSqFt: 6800,
      furnishing: 'fully-furnished',
      parking: 4,
      floorNumber: 0,
      totalFloors: 3,
      facing: 'North-East',
      age: 'New Construction',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Private Swimming Pool',
      'Private Elevator',
      'Home Theatre',
      'Private Garden',
      'Solar Rooftop Grid',
      'Smart Automation',
      'Servant Quarters',
      '4 Car Covered Garage',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[0], caption: 'Villa Night Elevation & Infinity Pool', order: 1 },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Double-Height Living Atrium', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[1], caption: 'Presidential Master Suite', order: 3 },
      { url: MEDIA_CATALOG.kitchens[1], caption: 'Matte Charcoal Open Chef Kitchen', order: 4 },
      { url: MEDIA_CATALOG.amenities[0], caption: 'Rooftop Lounge and Jacuzzi', order: 5 },
    ],
    videoUrl: MEDIA_CATALOG.videos[1],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    ownerEmail: 'agent@mailinator.com',
    reraNumber: 'P02400009812',
    views: 8900,
    isVerified: true,
    isFeatured: true,
  },

  // 3. Hyderabad - Kokapet 4BHK Sky Villa Penthouse
  {
    title: 'Sky Villa Penthouse with 1,200 sq.ft Private Deck at Kokapet Neopolis',
    slug: 'sky-villa-penthouse-private-deck-kokapet-neopolis',
    description:
      'Experience the pinnacle of sky-living in Hyderabad’s futuristic Neopolis corridor. 4BHK Duplex Penthouse spanning 4,850 sq.ft with 18-ft ceiling heights, private plunge pool on the deck, and private express elevator.',
    price: 58500000,
    listingType: 'sale',
    propertyType: 'penthouse',
    propertySubType: 'Duplex Penthouse',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Tower Alpha, Kokapet Neopolis SEZ',
      locality: 'Kokapet',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500075',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.3245, 17.3912] },
    parcelAreaSqFt: 4850,
    features: {
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      areaSqFt: 4850,
      furnishing: 'semi-furnished',
      parking: 3,
      floorNumber: 48,
      totalFloors: 50,
      facing: 'East',
      age: 'Under Construction',
      possessionStatus: 'Possession by Dec 2026',
    },
    amenities: [
      'Private Plunge Pool',
      'Express Penthouse Elevator',
      'Helipad Access',
      'Sky Lounge',
      'Cigar Room',
      'Concierge Service',
      'Smart Access Control',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[4], caption: 'Duplex Penthouse Sky Salon', order: 1 },
      { url: MEDIA_CATALOG.exteriors[4], caption: 'Tower Penthouse Crown Elevation', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[2], caption: 'Minimalist Serene Sky Bedroom', order: 3 },
      { url: MEDIA_CATALOG.amenities[4], caption: '180-degree Deck Sunset View', order: 4 },
    ],
    videoUrl: MEDIA_CATALOG.videos[2],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    ownerEmail: 'agent@mailinator.com',
    views: 6300,
    isVerified: true,
    isFeatured: true,
  },

  // 4. Mumbai - Worli Sea-Facing 4BHK at The World Towers
  {
    title: 'Iconic Arabian Sea-Facing 4BHK Residence at Lodha World View',
    slug: 'iconic-arabian-sea-facing-4bhk-lodha-world-view-worli',
    description:
      'Positioned high above Mumbai’s glittering skyline in Upper Worli. 3,700 sq.ft luxury residence designed with curved floor-to-ceiling glass wrapping around the Arabian Sea and Mahalaxmi Racecourse. Serviced by Six Senses.',
    price: 260000000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Sea-Facing Luxury Residence',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'World View, Lodha Place, Lower Parel',
      locality: 'Upper Worli',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400013',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [72.8258, 18.9986] },
    parcelAreaSqFt: 3700,
    features: {
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      areaSqFt: 3700,
      furnishing: 'fully-furnished',
      parking: 3,
      floorNumber: 54,
      totalFloors: 117,
      facing: 'West',
      age: '1-2 years',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Six Senses Wellness',
      'Concierge by Quintessentially',
      'Private Observatory',
      'Olympic Heated Indoor Pool',
      'Valet Parking',
      'Multi-tier Biometric Security',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[3], caption: 'Armani/Casa Curated Sea Living', order: 1 },
      { url: MEDIA_CATALOG.exteriors[2], caption: 'World Towers High Elevation', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[0], caption: 'Master Bed with Sunset Ocean View', order: 3 },
      { url: MEDIA_CATALOG.bathrooms[0], caption: 'Travertine Spa Tub overlooking Ocean', order: 4 },
    ],
    videoUrl: MEDIA_CATALOG.videos[4],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[1],
    ownerEmail: 'natasha.mehta@mailinator.com',
    projectSlug: 'the-world-towers-by-lodha',
    reraNumber: 'P51900008345',
    views: 15400,
    isVerified: true,
    isFeatured: true,
  },

  // 5. Mumbai - Bandra West Boutique 3BHK for Rent / Lease
  {
    title: 'Chic Designer 3BHK Apartment on Perry Cross Road, Bandra West',
    slug: 'chic-designer-3bhk-apartment-perry-cross-road-bandra-west',
    description:
      'Turnkey luxury rental in prime Bandra West. Fully styled by top interior designers with custom Scandinavian furnishings, Bose sound setup, high-end modular German kitchen, and tree-lined quiet avenue views.',
    price: 275000,
    listingType: 'rent',
    propertyType: 'apartment',
    propertySubType: 'Designer Rental Flat',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Near Otters Club, Perry Cross Road',
      locality: 'Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [72.8258, 19.0596] },
    parcelAreaSqFt: 1650,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      areaSqFt: 1650,
      furnishing: 'fully-furnished',
      parking: 2,
      floorNumber: 6,
      totalFloors: 12,
      facing: 'West',
      age: '0-1 year',
      possessionStatus: 'Immediate',
    },
    amenities: [
      'Gated Security',
      'Rooftop Deck',
      'Reserved Covered Parking',
      'High Speed Wi-Fi & Smart TV',
      'Pet Friendly',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[2], caption: 'Japandi Styled Living Room', order: 1 },
      { url: MEDIA_CATALOG.kitchens[3], caption: 'Sleek German Modular Kitchen', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[3], caption: 'Serene Bedroom Suite', order: 3 },
    ],
    videoUrl: MEDIA_CATALOG.videos[0],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[2],
    ownerEmail: 'meenakshi.iyer@mailinator.com',
    views: 5200,
    isVerified: true,
    isFeatured: true,
  },

  // 6. Bengaluru - Whitefield 4BHK Victorian Estate at Sobha Palm Meadows
  {
    title: 'Victorian 4BHK Sprawling Garden Villa at Sobha Palm Meadows',
    slug: 'victorian-4bhk-sprawling-garden-villa-sobha-palm-meadows',
    description:
      'Nestled in Bangalore’s most prestigious villa enclave. Features 4,100 sq.ft built area surrounded by half an acre of private manicured lawns, fruit orchards, separate staff annex, and double garage.',
    price: 52000000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Colonial Gated Villa',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Villa 14, Palm Meadows, Varthur Main Road',
      locality: 'Whitefield',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560066',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [77.7499, 12.9698] },
    parcelAreaSqFt: 4100,
    features: {
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      areaSqFt: 4100,
      furnishing: 'semi-furnished',
      parking: 3,
      floorNumber: 0,
      totalFloors: 2,
      facing: 'East',
      age: '3-5 years',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Private Garden & Patio',
      'Access to Club Meadows',
      'Olympic Swimming Pool',
      'Tennis Courts',
      '24/7 Security Patrol',
      'Solar Water Heating',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[5], caption: 'Colonial Villa Facade and Green Lawns', order: 1 },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Grand Living Room with French Windows', order: 2 },
      { url: MEDIA_CATALOG.bedrooms[1], caption: 'Master Bed with Garden View', order: 3 },
      { url: MEDIA_CATALOG.amenities[3], caption: 'Lush 40-Acre Tree Canopy Enclave', order: 4 },
    ],
    videoUrl: MEDIA_CATALOG.videos[3],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    ownerEmail: 'owner@mailinator.com',
    projectSlug: 'sobha-palm-meadows',
    reraNumber: 'PRM/KA/RERA/1251/446/PR/171015/000412',
    views: 7800,
    isVerified: true,
    isFeatured: true,
  },

  // 7. Bengaluru - Indiranagar 3BHK Penthouse with Rooftop Jacuzzi
  {
    title: 'Luxury 3BHK Penthouse with Private Rooftop Garden in 100ft Road Indiranagar',
    slug: 'luxury-3bhk-penthouse-private-rooftop-garden-indiranagar',
    description:
      'Located 2 minutes from 100ft Road in prime Indiranagar. 2,800 sq.ft boutique penthouse with private rooftop garden, outdoor open-air jacuzzi, private elevator access, and bespoke teak finishes.',
    price: 38500000,
    listingType: 'sale',
    propertyType: 'penthouse',
    propertySubType: 'Boutique Penthouse',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: '12th Main Road, HAL 2nd Stage',
      locality: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [77.6412, 12.9719] },
    parcelAreaSqFt: 2800,
    features: {
      bedrooms: 3,
      bathrooms: 4,
      balconies: 2,
      areaSqFt: 2800,
      furnishing: 'fully-furnished',
      parking: 2,
      floorNumber: 5,
      totalFloors: 5,
      facing: 'North-East',
      age: '1-2 years',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Private Rooftop Jacuzzi',
      'Private Terrace Garden',
      'Keycard Private Lift',
      'Full Home Automation',
      '100% DG Power Backup',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[0], caption: 'Rooftop Lounge Atrium', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[0], caption: 'Minimalist Suite', order: 2 },
      { url: MEDIA_CATALOG.amenities[4], caption: 'Indiranagar Canopy Sunset View', order: 3 },
    ],
    videoUrl: MEDIA_CATALOG.videos[1],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[2],
    ownerEmail: 'priya.sundaram@mailinator.com',
    views: 6400,
    isVerified: true,
    isFeatured: true,
  },

  // 8. Gurgaon - DLF Phase 5 Super-Luxury 4BHK at The Camellias
  {
    title: 'Super-Luxury 4BHK Golf Residence at DLF The Camellias',
    slug: 'super-luxury-4bhk-golf-residence-dlf-the-camellias',
    description:
      '7,500 sq.ft of pure luxury overlooking the Arnold Palmer Golf Course. 12-ft clear ceiling heights, private elevator lobby, wrap-around sunset deck, Italian marble bathrooms, and dedicated butler pantry.',
    price: 340000000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Golf Course Super-Luxury Condominium',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Tower 4, The Camellias, DLF Phase 5',
      locality: 'Golf Course Road',
      city: 'Gurgaon',
      state: 'Haryana',
      pincode: '122002',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [77.1025, 28.4595] },
    parcelAreaSqFt: 7500,
    features: {
      bedrooms: 4,
      bathrooms: 5,
      balconies: 3,
      areaSqFt: 7500,
      furnishing: 'fully-furnished',
      parking: 4,
      floorNumber: 22,
      totalFloors: 38,
      facing: 'East',
      age: '0-1 year',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Golf Course Frontage',
      'Private 1.3M sq.ft Club',
      'Helipad Access',
      'Concierge & Chauffeur Services',
      'LEED Platinum Green Features',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[4], caption: '7,500 sq.ft Master Living', order: 1 },
      { url: MEDIA_CATALOG.exteriors[1], caption: 'Camellias Lakefront Tower Facade', order: 2 },
      { url: MEDIA_CATALOG.amenities[3], caption: 'Private Golf Greens', order: 3 },
      { url: MEDIA_CATALOG.bathrooms[0], caption: 'Italian Spa Master Bath', order: 4 },
    ],
    videoUrl: MEDIA_CATALOG.videos[1],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[0],
    ownerEmail: 'dlf.sales@mailinator.com',
    projectSlug: 'dlf-the-camellias',
    reraNumber: 'HRERA-PKL-GGM-123-2017',
    views: 22100,
    isVerified: true,
    isFeatured: true,
  },

  // 9. Pune - Baner High-Street 3BHK Modern Family Condo
  {
    title: 'Spacious 3BHK Vastu Compliant Flat with Hill View in Baner',
    slug: 'spacious-3bhk-vastu-compliant-flat-hill-view-baner-pune',
    description:
      'Located in prime Baner near Balewadi High Street. Offering unhindered views of Baner Hills, 3 wide balconies, modular kitchen with Bosch appliances, swimming pool, and gym in a boutique gated community.',
    price: 15500000,
    listingType: 'sale',
    propertyType: 'apartment',
    propertySubType: 'Multistorey Apartment',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Near Balewadi High Street, Baner Main Road',
      locality: 'Baner',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411045',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [73.7868, 18.559] },
    parcelAreaSqFt: 1680,
    features: {
      bedrooms: 3,
      bathrooms: 3,
      balconies: 3,
      areaSqFt: 1680,
      furnishing: 'semi-furnished',
      parking: 2,
      floorNumber: 14,
      totalFloors: 22,
      facing: 'East',
      age: '1-2 years',
      possessionStatus: 'Ready to Move',
    },
    amenities: [
      'Clubhouse',
      'Swimming Pool',
      'Gymnasium',
      'Kids Play Area',
      'Power Backup',
      'Solar Water Heating',
    ],
    media: [
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Bright Living Room with Balcony', order: 1 },
      { url: MEDIA_CATALOG.bedrooms[2], caption: 'Cozy Master Suite', order: 2 },
      { url: MEDIA_CATALOG.kitchens[2], caption: 'Spacious Parallel Kitchen', order: 3 },
    ],
    videoUrl: MEDIA_CATALOG.videos[2],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[2],
    ownerEmail: 'agent@mailinator.com',
    views: 3900,
    isVerified: true,
    isFeatured: false,
  },

  // 10. Commercial Grade-A Office in BKC Mumbai for Lease
  {
    title: 'Grade-A Plug & Play Corporate Office Suite (4,500 sq.ft) in BKC Mumbai',
    slug: 'grade-a-plug-and-play-corporate-office-suite-bkc-mumbai',
    description:
      'Fully furnished Grade-A corporate office ready for occupancy in Bandra Kurla Complex. 55 workstations, 3 executive cabins, 16-seater boardroom with video conferencing, cafeteria, server room, and 6 car parks.',
    price: 950000,
    listingType: 'lease',
    propertyType: 'commercial',
    propertySubType: 'Commercial Office Space',
    status: 'available',
    listingTier: 'premium',
    address: {
      line1: 'Level 8, Maker Maxity, North Avenue',
      locality: 'Bandra Kurla Complex',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400051',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [72.8656, 19.0688] },
    parcelAreaSqFt: 4500,
    features: {
      bedrooms: 0,
      bathrooms: 4,
      balconies: 0,
      areaSqFt: 4500,
      furnishing: 'fully-furnished',
      parking: 6,
      floorNumber: 8,
      totalFloors: 16,
      facing: 'North',
      age: '0-1 year',
      possessionStatus: 'Immediate',
    },
    amenities: [
      'High Speed Destination Elevators',
      'Central AC with Air Purifiers',
      '100% DG Power Backup',
      '24/7 Security & CCTV',
      'Cafeteria & Food Court',
      'Visitor Parking',
    ],
    media: [
      { url: MEDIA_CATALOG.commercial[0], caption: '55-Seater Modern Workfloor', order: 1 },
      { url: MEDIA_CATALOG.commercial[1], caption: '16-Seater Executive Boardroom', order: 2 },
      { url: MEDIA_CATALOG.commercial[2], caption: 'BKC Glass Facade Tower', order: 3 },
    ],
    videoUrl: MEDIA_CATALOG.videos[1],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[3],
    ownerEmail: 'natasha.mehta@mailinator.com',
    views: 6100,
    isVerified: true,
    isFeatured: true,
  },

  // 11. Gated Residential Villa Plot in Tellapur, Hyderabad
  {
    title: 'RERA Approved 500 Sq.Yds Corner Villa Plot in Gated Township, Tellapur',
    slug: 'rera-approved-500-sqyds-corner-villa-plot-tellapur-hyderabad',
    description:
      'Prime North-East corner plot measuring 500 sq.yards in a high-end 60-acre villa community. Clear HMDA & RERA approvals, 60ft wide blacktop roads, underground electrical cabling, and instant bank loan approval.',
    price: 32500000,
    listingType: 'sale',
    propertyType: 'plot',
    propertySubType: 'Residential Plot',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Sector 4, Near Outer Ring Road Exit 2',
      locality: 'Tellapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500019',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [78.275, 17.458] },
    parcelPolygon: {
      type: 'Polygon',
      coordinates: [
        [
          [78.2745, 17.4575],
          [78.2755, 17.4575],
          [78.2755, 17.4585],
          [78.2745, 17.4585],
          [78.2745, 17.4575],
        ],
      ],
    },
    parcelAreaSqFt: 4500,
    features: {
      areaSqFt: 4500,
      facing: 'North-East',
      possessionStatus: 'Immediate Registration',
    },
    amenities: [
      'Gated Boundary Wall',
      'Underground Drainage & Water Lines',
      'Avenue Plantations',
      'Clubhouse Access',
      '24/7 Security Patrol',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[0], caption: 'Gated Villa Plot Enclave', order: 1 },
      { url: MEDIA_CATALOG.amenities[3], caption: 'Central Landscaped Parkways', order: 2 },
    ],
    ownerEmail: 'owner@mailinator.com',
    reraNumber: 'P02400006711',
    views: 4500,
    isVerified: true,
    isFeatured: false,
  },

  // 12. Greater Noida - 3BHK Golf Villa at Godrej Golf Links
  {
    title: 'Luxury 3BHK Triplex Golf Villa with Lawn at Godrej Golf Links',
    slug: 'luxury-3bhk-triplex-golf-villa-godrej-golf-links',
    description:
      'Independent triplex golf villa with personal rooftop terrace, private parking for 2 cars, expansive double balcony looking out to the 9-hole golf greens, and international sports academy privileges.',
    price: 28500000,
    listingType: 'sale',
    propertyType: 'villa',
    propertySubType: 'Golf Villa',
    status: 'available',
    listingTier: 'featured',
    address: {
      line1: 'Villa 108, Sector 27, Pari Chowk',
      locality: 'Greater Noida West',
      city: 'Greater Noida',
      state: 'Uttar Pradesh',
      pincode: '201308',
      country: 'India',
    },
    location: { type: 'Point', coordinates: [77.502, 28.474] },
    parcelAreaSqFt: 2500,
    features: {
      bedrooms: 3,
      bathrooms: 4,
      balconies: 2,
      areaSqFt: 2500,
      furnishing: 'semi-furnished',
      parking: 2,
      floorNumber: 0,
      totalFloors: 3,
      facing: 'North-East',
      age: 'Under Construction',
      possessionStatus: 'Possession by Dec 2026',
    },
    amenities: [
      '9-Hole Golf Course View',
      'Private Lawn',
      'Swimming Pool',
      'Prakash Padukone Sports Academy',
      'Power Backup',
    ],
    media: [
      { url: MEDIA_CATALOG.exteriors[0], caption: 'Villa Garden Facade', order: 1 },
      { url: MEDIA_CATALOG.livingRooms[1], caption: 'Open Living & Dining', order: 2 },
      { url: MEDIA_CATALOG.amenities[0], caption: 'Resort Swimming Pool', order: 3 },
    ],
    videoUrl: MEDIA_CATALOG.videos[2],
    virtualTourUrl: MEDIA_CATALOG.virtualTours[2],
    ownerEmail: 'builder@mailinator.com',
    projectSlug: 'godrej-golf-links',
    reraNumber: 'UPRERAPRJ2125',
    views: 5600,
    isVerified: true,
    isFeatured: true,
  },
];

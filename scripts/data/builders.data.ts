import { MEDIA_CATALOG } from './media-catalog';

export interface IBuilderData {
  name: string;
  slug: string;
  logo: string;
  description: string;
  establishedYear: number;
  totalProjects: number;
  completedProjects: number;
  ongoingProjects: number;
  rating: number;
  reviewCount?: number;
  contactEmail: string;
  contactPhone: string;
  website: string;
  city: string;
  isVerified: boolean;
  userEmail: string; // Associated User email
  awards: Array<{
    title: string;
    issuedBy: string;
    year: number;
    category: 'architecture' | 'sustainability' | 'delivery_excellence' | 'luxury' | 'affordable_housing' | 'other';
    isVerified: boolean;
  }>;
  accreditations: Array<{
    name: string;
    body: string;
  }>;
}

export const BUILDERS_DATA: IBuilderData[] = [
  // 1. Prestige Group (Bangalore, Karnataka)
  {
    name: 'Prestige Group',
    slug: 'prestige-group',
    logo: MEDIA_CATALOG.builderLogos.prestige,
    description:
      'Prestige Group is one of India’s premier real estate developers with over 35 years of legacy in crafting residential townships, Grade-A tech parks, luxury retail destinations, and hospitality hubs across South India.',
    establishedYear: 1986,
    totalProjects: 142,
    completedProjects: 118,
    ongoingProjects: 24,
    rating: 4.8,
    reviewCount: 42,
    contactEmail: 'prestige.contact@mailinator.com',
    contactPhone: '+919999900005',
    website: 'https://www.prestigeconstructions.com',
    city: 'Bangalore',
    isVerified: true,
    userEmail: 'builder@mailinator.com',
    awards: [
      {
        title: 'Developer of the Year - Residential (South)',
        issuedBy: 'CNBC-Awaaz Real Estate Awards',
        year: 2024,
        category: 'luxury',
        isVerified: true,
      },
      {
        title: 'Green Building Leadership Award (LEED Platinum)',
        issuedBy: 'Indian Green Building Council (IGBC)',
        year: 2025,
        category: 'sustainability',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'RERA Registered Builder', body: 'Karnataka RERA / TS RERA' },
      { name: 'CREDAI National Member', body: 'CREDAI India' },
    ],
  },

  // 2. SHOBHA Limited (Bangalore, Karnataka)
  {
    name: 'SHOBHA Limited',
    slug: 'shobha-limited',
    logo: MEDIA_CATALOG.builderLogos.sobha,
    description:
      'SHOBHA Limited is India’s premier backward integrated real estate company, famed for its German engineering precision, in-house glazing and wood-working manufacturing units, and zero-compromise handover standards.',
    establishedYear: 1995,
    totalProjects: 110,
    completedProjects: 92,
    ongoingProjects: 18,
    rating: 4.9,
    reviewCount: 36,
    contactEmail: 'shobha.projects@mailinator.com',
    contactPhone: '+919999900006',
    website: 'https://www.sobha.com',
    city: 'Bangalore',
    isVerified: true,
    userEmail: 'shobha.builder@mailinator.com',
    awards: [
      {
        title: 'Best Construction Quality Excellence Award',
        issuedBy: 'Construction Week India Awards',
        year: 2024,
        category: 'delivery_excellence',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'RERA Registered Builder', body: 'Karnataka RERA' },
      { name: 'ISO 14001:2015 Environmental System', body: 'Bureau Veritas' },
      { name: 'CREDAI Karnataka Lifetime Member', body: 'CREDAI' },
    ],
  },

  // 3. Lodha Group (Mumbai, Maharashtra)
  {
    name: 'Lodha Group',
    slug: 'lodha-group',
    logo: MEDIA_CATALOG.builderLogos.lodha,
    description:
      'Lodha Group (Macrotech Developers) is one of India’s largest real estate developers by residential sales value, creator of landmark superstructures and iconic master-planned communities.',
    establishedYear: 1980,
    totalProjects: 130,
    completedProjects: 105,
    ongoingProjects: 25,
    rating: 4.8,
    reviewCount: 58,
    contactEmail: 'lodha.luxury@mailinator.com',
    contactPhone: '+919999900007',
    website: 'https://www.lodhagroup.in',
    city: 'Mumbai',
    isVerified: true,
    userEmail: 'lodha.builder@mailinator.com',
    awards: [
      {
        title: 'Skyline Architecture of the Year',
        issuedBy: 'World Architecture Festival Selection',
        year: 2024,
        category: 'architecture',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'RERA Registered Builder', body: 'MahaRERA' },
      { name: 'CREDAI-MCHI Apex Body Member', body: 'CREDAI' },
    ],
  },

  // 4. Purva Properties (Chennai, Tamil Nadu)
  {
    name: 'Purva Properties',
    slug: 'purva-properties',
    logo: MEDIA_CATALOG.builderLogos.purva,
    description:
      'Purva Properties (Puravankara Limited) has over four decades of domain expertise with a sterling reputation for transparency, timely project completions, and theme-based lifestyle enclaves.',
    establishedYear: 1975,
    totalProjects: 85,
    completedProjects: 72,
    ongoingProjects: 13,
    rating: 4.7,
    reviewCount: 29,
    contactEmail: 'purva.sales@mailinator.com',
    contactPhone: '+919999900008',
    website: 'https://www.puravankara.com',
    city: 'Chennai',
    isVerified: true,
    userEmail: 'purva.builder@mailinator.com',
    awards: [
      {
        title: 'Theme-Based Development of the Year',
        issuedBy: 'Realty+ Conclave & Excellence Awards',
        year: 2024,
        category: 'architecture',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'RERA Registered Builder', body: 'TNRERA' },
      { name: 'CREDAI Chennai Member', body: 'CREDAI' },
    ],
  },

  // 5. Sunshine Homes (Hyderabad, Telangana)
  {
    name: 'Sunshine Homes',
    slug: 'sunshine-homes',
    logo: MEDIA_CATALOG.builderLogos.sunshine,
    description:
      'Sunshine Homes is a prominent developer based in Hyderabad specializing in luxury gated communities, biophilic residential projects, and vastu-compliant villas in Madhapur and HITEC City.',
    establishedYear: 2005,
    totalProjects: 38,
    completedProjects: 32,
    ongoingProjects: 6,
    rating: 4.8,
    reviewCount: 18,
    contactEmail: 'sunshine.homes@mailinator.com',
    contactPhone: '+919999900009',
    website: 'https://www.sunshinehomes.in',
    city: 'Hyderabad',
    isVerified: true,
    userEmail: 'sunshine.builder@mailinator.com',
    awards: [
      {
        title: 'Excellence in Gated Community Living',
        issuedBy: 'Telangana Real Estate Awards',
        year: 2024,
        category: 'luxury',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'RERA Registered Builder', body: 'TS RERA' },
      { name: 'TREDA Corporate Member', body: 'TREDA' },
    ],
  },

  // 6. Prestige Flats (Mumbai, Maharashtra)
  {
    name: 'Prestige Flats',
    slug: 'prestige-flats',
    logo: MEDIA_CATALOG.builderLogos.prestigeflats,
    description:
      'Prestige Flats is dedicated to ultra-modern boutique apartments, sea-facing condominiums, and redevelopment high-rises across premier micro-markets in Mumbai.',
    establishedYear: 2012,
    totalProjects: 24,
    completedProjects: 19,
    ongoingProjects: 5,
    rating: 4.7,
    reviewCount: 15,
    contactEmail: 'prestige.flats@mailinator.com',
    contactPhone: '+919999900010',
    website: 'https://www.prestigeflats.in',
    city: 'Mumbai',
    isVerified: true,
    userEmail: 'prestigeflats.builder@mailinator.com',
    awards: [
      {
        title: 'Boutique Luxury Condos of the Year',
        issuedBy: 'Mumbai Real Estate Summit',
        year: 2025,
        category: 'luxury',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'RERA Registered Builder', body: 'MahaRERA' },
      { name: 'CREDAI-MCHI Member', body: 'CREDAI' },
    ],
  },
];

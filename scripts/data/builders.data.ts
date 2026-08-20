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
  {
    name: 'Prestige Estates Projects Ltd',
    slug: 'prestige-estates-projects',
    logo: MEDIA_CATALOG.builderLogos.prestige,
    description:
      'Prestige Group is one of India’s premier real estate developers with over 35 years of legacy in crafting residential townships, Grade-A tech parks, luxury retail destinations, and hospitality hubs across South India.',
    establishedYear: 1986,
    totalProjects: 142,
    completedProjects: 118,
    ongoingProjects: 24,
    rating: 4.8,
    contactEmail: 'prestige.contact@mailinator.com',
    contactPhone: '+919999900005',
    website: 'https://www.prestigeconstructions.com',
    city: 'Bengaluru',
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
      { name: 'CREDAI National Member', body: 'CREDAI India' },
      { name: 'ISO 9001:2015 Certified Developer', body: 'TUV SUD' },
    ],
  },
  {
    name: 'DLF Luxury Living',
    slug: 'dlf-luxury-living',
    logo: MEDIA_CATALOG.builderLogos.dlf,
    description:
      'DLF is India’s largest publicly listed real estate company with 75+ years of track record in delivering landmark communities, iconic super-luxury condominiums like The Camellias and CyberCity integrated business districts.',
    establishedYear: 1946,
    totalProjects: 180,
    completedProjects: 165,
    ongoingProjects: 15,
    rating: 4.9,
    contactEmail: 'dlf.sales@mailinator.com',
    contactPhone: '+919999900006',
    website: 'https://www.dlf.in',
    city: 'Gurgaon',
    isVerified: true,
    userEmail: 'dlf.sales@mailinator.com',
    awards: [
      {
        title: 'Iconic Super Luxury Project of the Decade',
        issuedBy: 'Economic Times Real Estate Conclave',
        year: 2025,
        category: 'luxury',
        isVerified: true,
      },
      {
        title: 'Best Master Planned Community - Delhi NCR',
        issuedBy: 'Realty+ Excellence Awards',
        year: 2024,
        category: 'architecture',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'USGBC Platinum Portfolio Partner', body: 'US Green Building Council' },
      { name: 'NAREDCO Member of Standing', body: 'NAREDCO India' },
    ],
  },
  {
    name: 'Godrej Properties Ltd',
    slug: 'godrej-properties-ltd',
    logo: MEDIA_CATALOG.builderLogos.godrej,
    description:
      'Godrej Properties brings the Godrej Group philosophy of innovation, sustainability, and excellence to the real estate industry. Every development combines a 127-year legacy of trust with cutting-edge design and green technology.',
    establishedYear: 1990,
    totalProjects: 98,
    completedProjects: 74,
    ongoingProjects: 24,
    rating: 4.7,
    contactEmail: 'godrej.care@mailinator.com',
    contactPhone: '+919999900021',
    website: 'https://www.godrejproperties.com',
    city: 'Mumbai',
    isVerified: true,
    userEmail: 'builder@mailinator.com',
    awards: [
      {
        title: 'Most Trusted Real Estate Brand',
        issuedBy: 'Brand Trust Report India',
        year: 2024,
        category: 'delivery_excellence',
        isVerified: true,
      },
      {
        title: 'GRESB Regional Sector Leader in Sustainability',
        issuedBy: 'Global Real Estate Sustainability Benchmark',
        year: 2025,
        category: 'sustainability',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'GRESB Real Estate Member', body: 'GRESB Netherlands' },
      { name: 'CREDAI MCHI Corporate Partner', body: 'CREDAI-MCHI' },
    ],
  },
  {
    name: 'Sobha Developers Ltd',
    slug: 'sobha-developers-ltd',
    logo: MEDIA_CATALOG.builderLogos.sobha,
    description:
      'Sobha is India’s only backward integrated real estate company, famed for its German engineering precision, in-house glazing and wood-working manufacturing units, and zero-compromise handover standards.',
    establishedYear: 1995,
    totalProjects: 110,
    completedProjects: 92,
    ongoingProjects: 18,
    rating: 4.9,
    contactEmail: 'sobha.projects@mailinator.com',
    contactPhone: '+919999900007',
    website: 'https://www.sobha.com',
    city: 'Bengaluru',
    isVerified: true,
    userEmail: 'sobha.projects@mailinator.com',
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
      { name: 'ISO 14001:2015 Environmental System', body: 'Bureau Veritas' },
      { name: 'CREDAI Karnataka Lifetime Member', body: 'CREDAI' },
    ],
  },
  {
    name: 'Lodha Luxury Group',
    slug: 'lodha-luxury-group',
    logo: MEDIA_CATALOG.builderLogos.lodha,
    description:
      'Lodha Group (Macrotech Developers) is one of India’s largest real estate developers by residential sales value, creator of landmark superstructures including The World Towers and Lodha Altamount.',
    establishedYear: 1980,
    totalProjects: 130,
    completedProjects: 105,
    ongoingProjects: 25,
    rating: 4.8,
    contactEmail: 'lodha.luxury@mailinator.com',
    contactPhone: '+919999900022',
    website: 'https://www.lodhagroup.in',
    city: 'Mumbai',
    isVerified: true,
    userEmail: 'builder@mailinator.com',
    awards: [
      {
        title: 'Skyline Architecture of the Year',
        issuedBy: 'World Architecture Festival Partner Selection',
        year: 2024,
        category: 'architecture',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'CREDAI-MCHI Apex Body Member', body: 'CREDAI' },
    ],
  },
  {
    name: 'Aparna Constructions & Estates',
    slug: 'aparna-constructions-estates',
    logo: MEDIA_CATALOG.builderLogos.aparna,
    description:
      'Aparna Constructions is Hyderabad and Andhra Pradesh’s leading gated community developer with a 100% on-time delivery record across 45+ projects spanning 30 million sq.ft of built space.',
    establishedYear: 1996,
    totalProjects: 52,
    completedProjects: 44,
    ongoingProjects: 8,
    rating: 4.7,
    contactEmail: 'aparna.info@mailinator.com',
    contactPhone: '+919999900023',
    website: 'https://www.aparnaconstructions.com',
    city: 'Hyderabad',
    isVerified: true,
    userEmail: 'builder@mailinator.com',
    awards: [
      {
        title: 'Fastest Delivery & Gated Community Excellence',
        issuedBy: 'Telangana Real Estate Leadership Awards',
        year: 2024,
        category: 'delivery_excellence',
        isVerified: true,
      },
    ],
    accreditations: [
      { name: 'TREDA Founding Member', body: 'Telangana Real Estate Developers Association' },
    ],
  },
];

import { MEDIA_CATALOG } from './media-catalog';

export interface IAdData {
  title: string;
  placement: 'hero_banner' | 'search_sidebar' | 'mobile_interstitial' | 'locality_top' | 'sponsored_feed';
  imageUrl: string;
  targetUrl: string;
  advertiserEmail: string;
  sponsoredType: 'banner' | 'property' | 'project' | 'builder';
  projectSlug?: string;
  builderSlug?: string;
  targetCities: string[];
  targetLocalities: string[];
  targetPropertyTypes: string[];
  budget: {
    totalBudget: number;
    dailyBudget: number;
    spentAmount: number;
    costPerClick: number;
    costPerImpression: number;
  };
  priority: number;
  impressions: number;
  clicks: number;
  startDate: Date;
  endDate: Date;
  status: 'active' | 'paused' | 'expired';
  tier: string;
  creatives: Array<{
    title: string;
    imageUrl: string;
    targetUrl: string;
    weight: number;
    impressions: number;
    clicks: number;
    tag?: string;
  }>;
}

const now = new Date();
const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

export const ADS_DATA: IAdData[] = [
  // 1. Hero Banner: Prestige High Fields
  {
    title: 'Prestige High Fields - Disney Themed Luxury Residences Ready to Move',
    placement: 'hero_banner',
    imageUrl: MEDIA_CATALOG.adBanners[0],
    targetUrl: '/projects/prestige-high-fields',
    advertiserEmail: 'builder@mailinator.com',
    sponsoredType: 'project',
    projectSlug: 'prestige-high-fields',
    targetCities: ['Hyderabad', 'Bengaluru', 'Mumbai'],
    targetLocalities: ['Financial District', 'Gachibowli', 'Kokapet'],
    targetPropertyTypes: ['apartment'],
    budget: {
      totalBudget: 250000,
      dailyBudget: 10000,
      spentAmount: 85000,
      costPerClick: 12.5,
      costPerImpression: 0.8,
    },
    priority: 10,
    impressions: 48500,
    clicks: 3420,
    startDate: new Date('2026-01-01'),
    endDate: nextMonth,
    status: 'active',
    tier: 'premium',
    creatives: [
      {
        title: 'Prestige High Fields - Ready 3BHK Homes',
        imageUrl: MEDIA_CATALOG.adBanners[0],
        targetUrl: '/projects/prestige-high-fields',
        weight: 60,
        impressions: 31000,
        clicks: 2200,
        tag: 'ready_to_move_variant',
      },
      {
        title: 'Experience Sky Living in Financial District',
        imageUrl: MEDIA_CATALOG.adBanners[1],
        targetUrl: '/projects/prestige-high-fields',
        weight: 40,
        impressions: 17500,
        clicks: 1220,
        tag: 'sky_living_variant',
      },
    ],
  },

  // 2. Sponsored Feed: DLF The Camellias
  {
    title: 'The Camellias - Ultra-Luxury Golf Residences on Golf Course Road',
    placement: 'sponsored_feed',
    imageUrl: MEDIA_CATALOG.adBanners[1],
    targetUrl: '/projects/dlf-the-camellias',
    advertiserEmail: 'dlf.sales@mailinator.com',
    sponsoredType: 'project',
    projectSlug: 'dlf-the-camellias',
    targetCities: ['Gurgaon', 'Delhi', 'Noida', 'Mumbai'],
    targetLocalities: ['Golf Course Road', 'DLF Phase 5'],
    targetPropertyTypes: ['apartment', 'penthouse'],
    budget: {
      totalBudget: 500000,
      dailyBudget: 20000,
      spentAmount: 160000,
      costPerClick: 25.0,
      costPerImpression: 1.5,
    },
    priority: 9,
    impressions: 32000,
    clicks: 1890,
    startDate: new Date('2026-01-10'),
    endDate: nextMonth,
    status: 'active',
    tier: 'premium',
    creatives: [],
  },

  // 3. Search Sidebar: Apex Luxury Interiors
  {
    title: 'Transform Your Home with Apex Luxury Turnkey Interiors',
    placement: 'search_sidebar',
    imageUrl: MEDIA_CATALOG.adBanners[2],
    targetUrl: '/vendors/apex-luxury-interiors-decor',
    advertiserEmail: 'vendor@mailinator.com',
    sponsoredType: 'banner',
    targetCities: ['Hyderabad', 'Bengaluru'],
    targetLocalities: ['Financial District', 'Jubilee Hills', 'Gachibowli', 'Whitefield'],
    targetPropertyTypes: ['apartment', 'villa'],
    budget: {
      totalBudget: 100000,
      dailyBudget: 5000,
      spentAmount: 42000,
      costPerClick: 8.0,
      costPerImpression: 0.5,
    },
    priority: 8,
    impressions: 21500,
    clicks: 1450,
    startDate: new Date('2026-01-15'),
    endDate: nextMonth,
    status: 'active',
    tier: 'featured',
    creatives: [],
  },
];

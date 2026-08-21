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
  // 1. Hero Banner: Prestige Group - Palm Residency
  {
    title: 'Palm Residency - Ultra-Luxury High Rise in Mega Hills Madhapur',
    placement: 'hero_banner',
    imageUrl: MEDIA_CATALOG.adBanners[0],
    targetUrl: '/properties/palm-residency-project-mega-hills',
    advertiserEmail: 'builder@mailinator.com',
    sponsoredType: 'property',
    builderSlug: 'prestige-group',
    targetCities: ['Hyderabad', 'Bangalore', 'Mumbai'],
    targetLocalities: ['Mega Hills', 'Madhapur', 'Financial District', 'Gachibowli'],
    targetPropertyTypes: ['apartment', 'villa'],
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
        title: 'Palm Residency - Ready 3BHK Homes in Mega Hills',
        imageUrl: MEDIA_CATALOG.adBanners[0],
        targetUrl: '/properties/palm-residency-project-mega-hills',
        weight: 60,
        impressions: 31000,
        clicks: 2200,
        tag: 'ready_to_move_variant',
      },
      {
        title: 'Experience Sky Living in Mega Hills Madhapur',
        imageUrl: MEDIA_CATALOG.adBanners[1],
        targetUrl: '/properties/palm-residency-project-mega-hills',
        weight: 40,
        impressions: 17500,
        clicks: 1220,
        tag: 'sky_living_variant',
      },
    ],
  },

  // 2. Sponsored Feed: Metropolitan Haven
  {
    title: 'Metropolitan Haven - 3 BHK Designer Residences in Mega Hills',
    placement: 'sponsored_feed',
    imageUrl: MEDIA_CATALOG.adBanners[1],
    targetUrl: '/properties/metropolitan-haven-mega-hills-madhapur',
    advertiserEmail: 'neha.sharma@mailinator.com',
    sponsoredType: 'property',
    targetCities: ['Hyderabad', 'Bangalore', 'Mumbai'],
    targetLocalities: ['Mega Hills', 'Madhapur', 'HITEC City'],
    targetPropertyTypes: ['apartment'],
    budget: {
      totalBudget: 150000,
      dailyBudget: 7500,
      spentAmount: 60000,
      costPerClick: 15.0,
      costPerImpression: 1.0,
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

  // 3. Search Sidebar: Modern Living Interiors
  {
    title: 'Transform Your Home with Modern Living Interiors',
    placement: 'search_sidebar',
    imageUrl: MEDIA_CATALOG.adBanners[2],
    targetUrl: '/vendors/modern-living-interiors',
    advertiserEmail: 'vendor@mailinator.com',
    sponsoredType: 'banner',
    targetCities: ['Hyderabad', 'Bangalore'],
    targetLocalities: ['Madhapur', 'Mega Hills', 'Gachibowli', 'Kondapur'],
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

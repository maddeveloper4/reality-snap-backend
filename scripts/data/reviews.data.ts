import { MEDIA_CATALOG } from './media-catalog';

export interface IReviewData {
  userEmail: string;
  targetType: 'property' | 'project' | 'builder' | 'vendor' | 'agent';
  targetSlug: string; // Identifier for relational resolution
  rating: number;
  comment: string;
  project?: string;
  completedDate?: string;
  photos?: string[];
  isVerifiedBuyer: boolean;
  helpfulCount: number;
  reply?: {
    message: string;
    repliedByEmail: string;
  };
}

export const REVIEWS_DATA: IReviewData[] = [
  // 1. Review by Rohit Sharma on Neha Sharma (Agent)
  {
    userEmail: 'rohit.sharma@mailinator.com',
    targetType: 'agent',
    targetSlug: 'neha.sharma@mailinator.com',
    rating: 5,
    comment:
      'Neha Sharma is exceptionally knowledgeable about Mega Hills and Madhapur residential properties. She gave us an in-depth tour of Luxurious Serenity Villa and facilitated a seamless negotiation process with the seller.',
    isVerifiedBuyer: true,
    helpfulCount: 28,
    reply: {
      message: 'Thank you Mr. Rohit Sharma for your kind words! It was an absolute pleasure assisting you and your family.',
      repliedByEmail: 'neha.sharma@mailinator.com',
    },
  },

  // 2. Review by Priya Reddy on Metropolitan Haven (Property)
  {
    userEmail: 'priya.reddy@mailinator.com',
    targetType: 'property',
    targetSlug: 'metropolitan-haven-mega-hills-madhapur',
    rating: 5,
    comment:
      'Visited Metropolitan Haven in Mega Hills. The natural breeze, open architectural plan, and finish quality are phenomenal. The views from the 14th floor are stunning!',
    photos: [MEDIA_CATALOG.livingRooms[1]],
    isVerifiedBuyer: true,
    helpfulCount: 34,
  },

  // 3. Review by Arun Kumar on Modern Living Interiors (Vendor)
  {
    userEmail: 'arun.kumar@mailinator.com',
    targetType: 'vendor',
    targetSlug: 'modern-living-interiors',
    rating: 5,
    comment:
      'Modern Living Interiors completely transformed our 4BHK villa. Their modular kitchen and warm lighting concepts exceeded our expectations. Timely handover and great professionalism.',
    photos: [MEDIA_CATALOG.kitchens[0], MEDIA_CATALOG.livingRooms[0]],
    isVerifiedBuyer: true,
    helpfulCount: 42,
    reply: {
      message: 'Thank you Arun! We are thrilled to have designed your dream home interior.',
      repliedByEmail: 'modernliving@mailinator.com',
    },
  },

  // 4. Review by Rohit Sharma on Prestige Group (Builder)
  {
    userEmail: 'rohit.sharma@mailinator.com',
    targetType: 'builder',
    targetSlug: 'prestige-group',
    rating: 5,
    comment:
      'Prestige Group developments represent benchmark construction quality and landscaping. Transparent paperwork and prompt handover schedule.',
    project: 'Prestige High Fields',
    completedDate: 'March 2024',
    isVerifiedBuyer: true,
    helpfulCount: 19,
  },

  // 5. Review by Priya Reddy on SmartNest Automation (Vendor)
  {
    userEmail: 'priya.reddy@mailinator.com',
    targetType: 'vendor',
    targetSlug: 'smartnest-automation',
    rating: 5,
    comment:
      'SmartNest integrated whole-home IoT controls for lighting and motorized blinds. Extremely responsive team and seamless app setup!',
    isVerifiedBuyer: true,
    helpfulCount: 22,
  },

  // 6. Review by Rahul Sen on Real Estate Consulting (Vendor)
  {
    userEmail: 'buyer@mailinator.com',
    targetType: 'vendor',
    targetSlug: 'real-estate-consulting',
    rating: 5,
    comment:
      'Thorough legal analysis and 30-year title verification conducted within 48 hours. Found all link documents in order, giving us 100% peace of mind.',
    isVerifiedBuyer: true,
    helpfulCount: 31,
  },
];

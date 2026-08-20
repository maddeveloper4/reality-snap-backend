import { MEDIA_CATALOG } from './media-catalog';

export interface IReviewData {
  userEmail: string;
  targetType: 'property' | 'project' | 'builder' | 'vendor' | 'agent';
  targetSlug: string; // Identifier for relational resolution
  rating: number;
  comment: string;
  photos?: string[];
  isVerifiedBuyer: boolean;
  helpfulCount: number;
  reply?: {
    message: string;
    repliedByEmail: string;
  };
}

export const REVIEWS_DATA: IReviewData[] = [
  // 1. Review on Prestige High Fields (Project)
  {
    userEmail: 'buyer@mailinator.com',
    targetType: 'project',
    targetSlug: 'prestige-high-fields',
    rating: 5,
    comment:
      'We moved into Tower 7 four months ago. The clubhouse amenities, landscaping, and maintenance are truly 5-star. Our kids love the Disney-themed pool and skating rink! Security is top-notch.',
    photos: [MEDIA_CATALOG.amenities[0], MEDIA_CATALOG.livingRooms[0]],
    isVerifiedBuyer: true,
    helpfulCount: 24,
    reply: {
      message: 'Thank you Mr. Sen for your wonderful review! We are delighted that your family is enjoying the lifestyle at Prestige High Fields.',
      repliedByEmail: 'builder@mailinator.com',
    },
  },
  {
    userEmail: 'ananya.rao@mailinator.com',
    targetType: 'project',
    targetSlug: 'prestige-high-fields',
    rating: 4,
    comment:
      'Great construction quality and peaceful surroundings despite being right in Financial District. Peak hour traffic near the Continental Hospital junction can be slightly congested, but overall exceptional project.',
    isVerifiedBuyer: true,
    helpfulCount: 15,
  },

  // 2. Review on The Camellias (Project)
  {
    userEmail: 'rohan.chawla@mailinator.com',
    targetType: 'project',
    targetSlug: 'dlf-the-camellias',
    rating: 5,
    comment:
      'Unmatched in the entire country. The 1.3 million sq.ft club and golf course views from the 22nd floor are breathtaking. The privacy, bespoke dining, and concierge are worth every rupee.',
    photos: [MEDIA_CATALOG.exteriors[1], MEDIA_CATALOG.livingRooms[4]],
    isVerifiedBuyer: true,
    helpfulCount: 42,
  },

  // 3. Review on Rajesh Malhotra (Agent)
  {
    userEmail: 'sneha.kapoor@mailinator.com',
    targetType: 'agent',
    targetSlug: 'agent@mailinator.com',
    rating: 5,
    comment:
      'Rajesh Malhotra and his team made our home search in Hyderabad seamless. He provided honest valuation insights, coordinated title searches, and negotiated the best price for our 3BHK flat.',
    isVerifiedBuyer: true,
    helpfulCount: 18,
    reply: {
      message: 'It was a pleasure assisting you Sneha! Wishing you and your family a wonderful time in your new home.',
      repliedByEmail: 'agent@mailinator.com',
    },
  },

  // 4. Review on Natasha Mehta (Agent)
  {
    userEmail: 'rohan.chawla@mailinator.com',
    targetType: 'agent',
    targetSlug: 'natasha.mehta@mailinator.com',
    rating: 5,
    comment:
      'Natasha is the gold standard for luxury property advisory in South Mumbai. Her market knowledge of Worli and Bandra West sea-facing condominiums is unmatched.',
    isVerifiedBuyer: true,
    helpfulCount: 31,
  },

  // 5. Review on Apex Luxury Interiors (Vendor)
  {
    userEmail: 'buyer@mailinator.com',
    targetType: 'vendor',
    targetSlug: 'apex-luxury-interiors-decor',
    rating: 5,
    comment:
      'Apex transformed our empty apartment into a modern masterpiece. The German modular fittings and fluted timber wall panels look gorgeous. Delivered 1 week ahead of schedule!',
    photos: [MEDIA_CATALOG.kitchens[0], MEDIA_CATALOG.livingRooms[0]],
    isVerifiedBuyer: true,
    helpfulCount: 29,
    reply: {
      message: 'Thank you Rahul! It was our pleasure bringing your vision to reality.',
      repliedByEmail: 'vendor@mailinator.com',
    },
  },

  // 6. Review on LexJuris Property Advocates (Vendor)
  {
    userEmail: 'sneha.kapoor@mailinator.com',
    targetType: 'vendor',
    targetSlug: 'lexjuris-property-legal-advocates',
    rating: 5,
    comment:
      'Very thorough 30-year title verification. They discovered a missing link document which was rectified before registration, saving us from potential litigation.',
    isVerifiedBuyer: true,
    helpfulCount: 21,
  },

  // 7. Review on Property (Prestige High Fields 3BHK Condo)
  {
    userEmail: 'ananya.rao@mailinator.com',
    targetType: 'property',
    targetSlug: 'ultra-luxury-3bhk-high-floor-condo-prestige-high-fields',
    rating: 5,
    comment:
      'Visited this flat on the 36th floor. The natural breeze, panoramic view, and marble interior finish are top-tier. Perfect for families working in Financial District.',
    isVerifiedBuyer: true,
    helpfulCount: 12,
  },
];

import { MEDIA_CATALOG } from './media-catalog';

export interface IVendorData {
  name: string;
  slug: string;
  category:
    | 'interior_design'
    | 'legal_advisory'
    | 'architecture'
    | 'home_loans'
    | 'cleaning'
    | 'packers_movers'
    | 'general_maintenance';
  description: string;
  phone: string;
  email: string;
  website: string;
  city: string;
  address: string;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  yearsInOperation: number;
  teamSize: number;
  cities: string[];
  availability: boolean;
  whatsappNumber: string;
  pricing: {
    type: string;
    startingPrice: number;
    currency: string;
  };
  logo: string;
  coverImage: string;
  portfolio: Array<{
    title: string;
    description: string;
    images: string[];
  }>;
  workingDays: string[];
  workingHours: {
    start: string;
    end: string;
    slotDurationMinutes: number;
  };
  ownerEmail: string;
}

// Generate dynamic next 14 days slot dates
export function generateVendorSlots(countDays = 14) {
  const slots: Array<{ date: string; timeSlot: string; status: 'available' | 'booked' | 'blocked' }> = [];
  const times = ['10:00 AM - 11:00 AM', '11:30 AM - 12:30 PM', '02:00 PM - 03:00 PM', '04:00 PM - 05:00 PM'];

  for (let i = 0; i < countDays; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];

    times.forEach((t, idx) => {
      // randomly book 1 slot per day for realism
      const isBooked = (i + idx) % 5 === 0;
      slots.push({
        date: dateStr,
        timeSlot: t,
        status: isBooked ? 'booked' : 'available',
      });
    });
  }
  return slots;
}

export const VENDORS_DATA: IVendorData[] = [
  // 1. Interior Design: Apex Luxury Interiors
  {
    name: 'Apex Luxury Interiors & Decor',
    slug: 'apex-luxury-interiors-decor',
    category: 'interior_design',
    description:
      'Premier turnkey interior design firm specializing in Italian bespoke modular kitchens, smart lighting integration, European veneer carpentry, and 3D architectural visualization.',
    phone: '+919999900008',
    email: 'vendor@mailinator.com',
    website: 'https://apexinteriors.example.com',
    city: 'Hyderabad',
    address: 'Plot 120, Film Nagar Main Road, Jubilee Hills, Hyderabad',
    rating: 4.9,
    reviewCount: 112,
    isVerified: true,
    yearsInOperation: 11,
    teamSize: 34,
    cities: ['Hyderabad', 'Bengaluru', 'Mumbai'],
    availability: true,
    whatsappNumber: '+919999900008',
    pricing: {
      type: 'per_sqft',
      startingPrice: 1650,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.builderLogos.prestige,
    coverImage: MEDIA_CATALOG.livingRooms[0],
    portfolio: [
      {
        title: 'Modern Minimalist Penthouse - Financial District',
        description: 'Complete 4,200 sq.ft luxury interior transformation with custom Flos lighting.',
        images: [MEDIA_CATALOG.livingRooms[0], MEDIA_CATALOG.kitchens[0], MEDIA_CATALOG.bedrooms[0]],
      },
      {
        title: 'Contemporary Japandi Villa - Jubilee Hills',
        description: 'Warm timber panels, acoustic fluted walls, and minimalist Scandinavian furniture.',
        images: [MEDIA_CATALOG.livingRooms[2], MEDIA_CATALOG.kitchens[1], MEDIA_CATALOG.bathrooms[0]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: {
      start: '09:30',
      end: '18:30',
      slotDurationMinutes: 60,
    },
    ownerEmail: 'vendor@mailinator.com',
  },

  // 2. Legal Advisory: LexJuris Property Lawyers
  {
    name: 'LexJuris Property Legal Advocates',
    slug: 'lexjuris-property-legal-advocates',
    category: 'legal_advisory',
    description:
      'Senior High Court property advocates providing end-to-end 30-year title verification, RERA dispute representation, encumbrance verification, and agreement drafting.',
    phone: '+919999900009',
    email: 'legal@mailinator.com',
    website: 'https://lexjuris.in',
    city: 'Hyderabad',
    address: 'Chamber 402, High Court Commercial Complex, Hyderabad',
    rating: 4.9,
    reviewCount: 84,
    isVerified: true,
    yearsInOperation: 19,
    teamSize: 12,
    cities: ['Hyderabad', 'Bengaluru', 'Mumbai', 'Delhi'],
    availability: true,
    whatsappNumber: '+919999900009',
    pricing: {
      type: 'fixed_consultation',
      startingPrice: 15000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.builderLogos.dlf,
    coverImage: MEDIA_CATALOG.articleCovers[1],
    portfolio: [
      {
        title: 'Institutional Title Search for 40-Acre Land Parcel',
        description: 'Comprehensive 40-year search report with revenue records validation.',
        images: [MEDIA_CATALOG.articleCovers[1]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: {
      start: '10:00',
      end: '18:00',
      slotDurationMinutes: 60,
    },
    ownerEmail: 'legal@mailinator.com',
  },

  // 3. Architecture: Studio Metaphor Architects
  {
    name: 'Studio Metaphor Architecture & Masterplanning',
    slug: 'studio-metaphor-architecture',
    category: 'architecture',
    description:
      'Boutique architectural practice crafting climate-responsive luxury private residences, biophilic villas, and sustainable master plans with IGBC Gold certifications.',
    phone: '+919999900010',
    email: 'contact.metaphor@mailinator.com',
    website: 'https://metaphorarch.com',
    city: 'Bengaluru',
    address: 'Indiranagar 100ft Road, Bengaluru',
    rating: 4.8,
    reviewCount: 48,
    isVerified: true,
    yearsInOperation: 9,
    teamSize: 18,
    cities: ['Bengaluru', 'Hyderabad', 'Chennai'],
    availability: true,
    whatsappNumber: '+919999900010',
    pricing: {
      type: 'per_sqft',
      startingPrice: 180,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.builderLogos.godrej,
    coverImage: MEDIA_CATALOG.exteriors[1],
    portfolio: [
      {
        title: 'The Glass Horizon Villa',
        description: 'Passive cooling, cantilevered roofs, and natural stone courtyards.',
        images: [MEDIA_CATALOG.exteriors[1], MEDIA_CATALOG.exteriors[4]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: {
      start: '10:00',
      end: '19:00',
      slotDurationMinutes: 60,
    },
    ownerEmail: 'contact.metaphor@mailinator.com',
  },

  // 4. Home Loans & Financial Advisory: HDFC Reach Advisory
  {
    name: 'HDFC Reach Home Loan Advisory',
    slug: 'hdfc-reach-home-loan-advisory',
    category: 'home_loans',
    description:
      'Certified mortgage specialists providing doorstep document pickup, instant digital pre-approvals in 48 hours, balance transfer advisory, and special corporate interest rate discounts.',
    phone: '+919999900024',
    email: 'homeloans@mailinator.com',
    website: 'https://hdfcbank.com',
    city: 'Hyderabad',
    address: 'Financial District Branch, Gachibowli, Hyderabad',
    rating: 4.7,
    reviewCount: 140,
    isVerified: true,
    yearsInOperation: 22,
    teamSize: 45,
    cities: ['Hyderabad', 'Bengaluru', 'Mumbai', 'Pune', 'Delhi NCR'],
    availability: true,
    whatsappNumber: '+919999900024',
    pricing: {
      type: 'free_service',
      startingPrice: 0,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.bankLogos.hdfc,
    coverImage: MEDIA_CATALOG.articleCovers[4],
    portfolio: [],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: {
      start: '09:00',
      end: '18:00',
      slotDurationMinutes: 45,
    },
    ownerEmail: 'vendor@mailinator.com',
  },

  // 5. Packers & Movers: Agarwal Express Logistics
  {
    name: 'Agarwal Express Packers & Movers Ltd',
    slug: 'agarwal-express-packers-movers',
    category: 'packers_movers',
    description:
      'India’s trusted relocation partner with multi-layer bubble wrap protection, GPS-tracked container trucks, transit insurance coverage, and zero-breakage guarantee.',
    phone: '+919999900025',
    email: 'packers@mailinator.com',
    website: 'https://agarwalexpress.com',
    city: 'Hyderabad',
    address: 'Kukatpally Industrial Area, Hyderabad',
    rating: 4.8,
    reviewCount: 220,
    isVerified: true,
    yearsInOperation: 25,
    teamSize: 120,
    cities: ['Hyderabad', 'Bengaluru', 'Mumbai', 'Delhi NCR', 'Pune', 'Chennai'],
    availability: true,
    whatsappNumber: '+919999900025',
    pricing: {
      type: 'starting_rate',
      startingPrice: 6500,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.builderLogos.sobha,
    coverImage: MEDIA_CATALOG.exteriors[6],
    portfolio: [],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    workingHours: {
      start: '08:00',
      end: '20:00',
      slotDurationMinutes: 60,
    },
    ownerEmail: 'vendor@mailinator.com',
  },

  // 6. Deep Cleaning & Facility Care: UrbanShield
  {
    name: 'UrbanShield Deep Cleaning & Polishing',
    slug: 'urbanshield-deep-cleaning-polishing',
    category: 'cleaning',
    description:
      'Industrial-grade move-in deep cleaning, Italian diamond marble polishing, anti-viral sanitization, and upholstery steam extraction using German Kärcher equipment.',
    phone: '+919999900026',
    email: 'cleaning@mailinator.com',
    website: 'https://urbanshield.in',
    city: 'Bengaluru',
    address: 'Koramangala 4th Block, Bengaluru',
    rating: 4.9,
    reviewCount: 95,
    isVerified: true,
    yearsInOperation: 7,
    teamSize: 28,
    cities: ['Bengaluru', 'Hyderabad', 'Mumbai'],
    availability: true,
    whatsappNumber: '+919999900026',
    pricing: {
      type: 'per_bhk',
      startingPrice: 3500,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.builderLogos.lodha,
    coverImage: MEDIA_CATALOG.bathrooms[0],
    portfolio: [],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    workingHours: {
      start: '08:30',
      end: '19:30',
      slotDurationMinutes: 60,
    },
    ownerEmail: 'vendor@mailinator.com',
  },
];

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
  completedProjects: number;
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
  // 1. Modern Living Interiors (Residential Interiors)
  {
    name: 'Modern Living Interiors',
    slug: 'modern-living-interiors',
    category: 'interior_design',
    description:
      'Premier residential interior design studio delivering turnkey bespoke luxury styling, Italian modular kitchens, and contemporary living spaces.',
    phone: '+919911100001',
    email: 'modernliving@mailinator.com',
    website: 'https://www.modernlivinginteriors.com',
    city: 'Hyderabad',
    address: 'Plot 45, Mega Hills Main Road, Madhapur, Hyderabad',
    rating: 4.9,
    reviewCount: 95,
    isVerified: true,
    yearsInOperation: 9,
    completedProjects: 120,
    teamSize: 32,
    cities: ['Hyderabad', 'Bangalore'],
    availability: true,
    whatsappNumber: '+919911100001',
    pricing: {
      type: 'Per Sq.Ft',
      startingPrice: 1600,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.livingRooms[0],
    portfolio: [
      {
        title: 'Modern Minimalist Villa - Mega Hills',
        description: 'Complete interior design with fluted wall panels and warm ambient illumination.',
        images: [MEDIA_CATALOG.livingRooms[0], MEDIA_CATALOG.kitchens[0]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:00', end: '19:00', slotDurationMinutes: 60 },
    ownerEmail: 'vendor@mailinator.com',
  },

  // 2. Prime Renovations (Turnkey Projects)
  {
    name: 'Prime Renovations',
    slug: 'prime-renovations',
    category: 'general_maintenance',
    description:
      'End-to-end home and commercial renovation specialists, structural remodeling, bathroom overhauls, and complete turnkey project transformations.',
    phone: '+919911100002',
    email: 'primerenovations@mailinator.com',
    website: 'https://www.primerenovations.in',
    city: 'Hyderabad',
    address: 'Road No 36, Jubilee Hills, Hyderabad',
    rating: 4.8,
    reviewCount: 68,
    isVerified: true,
    yearsInOperation: 11,
    completedProjects: 165,
    teamSize: 45,
    cities: ['Hyderabad'],
    availability: true,
    whatsappNumber: '+919911100002',
    pricing: {
      type: 'Turnkey Estimate',
      startingPrice: 50000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.exteriors[6],
    portfolio: [
      {
        title: 'Gated Villa Complete Makeover',
        description: 'Structural and aesthetic transformation of a 4BHK residence.',
        images: [MEDIA_CATALOG.livingRooms[1], MEDIA_CATALOG.bathrooms[0]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '08:30', end: '18:30', slotDurationMinutes: 60 },
    ownerEmail: 'prime.renovations@mailinator.com',
  },

  // 3. Metro Tiles Company (Flooring & Tiles)
  {
    name: 'Metro Tiles Company',
    slug: 'metro-tiles-company',
    category: 'interior_design',
    description:
      'Direct importer and installer of Italian glazed vitrified tiles, designer Spanish ceramics, natural quartz, and terrazzo floorings.',
    phone: '+919911100003',
    email: 'metrotiles@mailinator.com',
    website: 'https://www.metrotiles.com',
    city: 'Hyderabad',
    address: 'Gachibowli Outer Ring Road Junction, Hyderabad',
    rating: 4.7,
    reviewCount: 52,
    isVerified: true,
    yearsInOperation: 14,
    completedProjects: 210,
    teamSize: 25,
    cities: ['Hyderabad', 'Bangalore', 'Chennai'],
    availability: true,
    whatsappNumber: '+919911100003',
    pricing: {
      type: 'Per Sq.Ft Installed',
      startingPrice: 120,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.bathrooms[1],
    portfolio: [
      {
        title: 'Large-Format Porcelain Slab Installation',
        description: 'Seamless continuous floor surfaces for luxury condos.',
        images: [MEDIA_CATALOG.bathrooms[1], MEDIA_CATALOG.livingRooms[3]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:30', end: '19:30', slotDurationMinutes: 60 },
    ownerEmail: 'metro.tiles@mailinator.com',
  },

  // 4. Real Estate Consulting (Legal Analysis / Consulting)
  {
    name: 'Real Estate Consulting',
    slug: 'real-estate-consulting',
    category: 'legal_advisory',
    description:
      'High court registered real estate attorneys providing 30-year title verification, RERA due diligence, encumbrance verification, and deed drafting.',
    phone: '+919911100004',
    email: 'reconsulting@mailinator.com',
    website: 'https://www.realtylegalconsulting.com',
    city: 'Hyderabad',
    address: 'Cyber Towers, HITEC City, Hyderabad',
    rating: 4.9,
    reviewCount: 110,
    isVerified: true,
    yearsInOperation: 18,
    completedProjects: 340,
    teamSize: 16,
    cities: ['Hyderabad', 'Mumbai', 'Bangalore'],
    availability: true,
    whatsappNumber: '+919911100004',
    pricing: {
      type: 'Legal Opinion Report',
      startingPrice: 15000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.articleCovers[1],
    portfolio: [
      {
        title: 'Comprehensive 40-Year Title Search',
        description: 'Complete legal analysis report for commercial & residential transactions.',
        images: [MEDIA_CATALOG.articleCovers[1]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: { start: '09:00', end: '18:00', slotDurationMinutes: 60 },
    ownerEmail: 're.consulting@mailinator.com',
  },

  // 5. Vastu Properties (Vastu / Property Services)
  {
    name: 'Vastu Properties',
    slug: 'vastu-properties',
    category: 'architecture',
    description:
      'Scientific Vastu Shastra consultation, architectural orientation analysis, and energy grid alignments for residential villas, plots, and offices.',
    phone: '+919911100005',
    email: 'vastuproperties@mailinator.com',
    website: 'https://www.vastuproperties.com',
    city: 'Hyderabad',
    address: 'Madhapur Metro Station Road, Hyderabad',
    rating: 4.8,
    reviewCount: 76,
    isVerified: true,
    yearsInOperation: 20,
    completedProjects: 180,
    teamSize: 10,
    cities: ['Hyderabad', 'Bangalore', 'Chennai', 'Mumbai'],
    availability: true,
    whatsappNumber: '+919911100005',
    pricing: {
      type: 'Site Consultation',
      startingPrice: 11000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.floorPlans[1],
    portfolio: [
      {
        title: 'Vastu Layout Optimization for Luxury Villa',
        description: 'Custom floor plan layout balancing magnetic directions.',
        images: [MEDIA_CATALOG.floorPlans[1]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '10:00', end: '18:00', slotDurationMinutes: 60 },
    ownerEmail: 'vastu.properties@mailinator.com',
  },

  // 6. ABS Housing & Infra (Commercial Spaces / Turnkey Projects)
  {
    name: 'ABS Housing & Infra',
    slug: 'abs-housing-infra',
    category: 'architecture',
    description:
      'Specialized commercial interior fit-outs, enterprise corporate spaces, turnkey building management, and architectural planning.',
    phone: '+919911100006',
    email: 'abshousing@mailinator.com',
    website: 'https://www.abshousing.com',
    city: 'Hyderabad',
    address: 'Financial District, Nanakramguda, Hyderabad',
    rating: 4.8,
    reviewCount: 44,
    isVerified: true,
    yearsInOperation: 12,
    completedProjects: 95,
    teamSize: 60,
    cities: ['Hyderabad', 'Mumbai'],
    availability: true,
    whatsappNumber: '+919911100006',
    pricing: {
      type: 'Per Sq.Ft Commercial Fitout',
      startingPrice: 2200,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.commercial[0],
    portfolio: [
      {
        title: 'Tech Park Floor Plate Fitout',
        description: '20,000 sq.ft Grade-A tech workspace execution.',
        images: [MEDIA_CATALOG.commercial[0], MEDIA_CATALOG.commercial[1]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:00', end: '19:00', slotDurationMinutes: 60 },
    ownerEmail: 'abs.housing@mailinator.com',
  },

  // 7. Elite Electrical Care (Electrical Installation)
  {
    name: 'Elite Electrical Care',
    slug: 'elite-electrical-care',
    category: 'general_maintenance',
    description:
      'Certified electrical contracting, DB box wiring, surge protection, load balancing, and emergency maintenance for apartments and gated communities.',
    phone: '+919911100007',
    email: 'eliteelectrical@mailinator.com',
    website: 'https://www.eliteelectricalcare.com',
    city: 'Hyderabad',
    address: 'Madhapur 100 Feet Road, Hyderabad',
    rating: 4.9,
    reviewCount: 82,
    isVerified: true,
    yearsInOperation: 10,
    completedProjects: 140,
    teamSize: 28,
    cities: ['Hyderabad'],
    availability: true,
    whatsappNumber: '+919911100007',
    pricing: {
      type: 'Service Inspection',
      startingPrice: 850,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.livingRooms[2],
    portfolio: [
      {
        title: 'Complete Villa Rewiring & Smart MCBs',
        description: 'Heavy duty phase distribution setup.',
        images: [MEDIA_CATALOG.livingRooms[2]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    workingHours: { start: '08:00', end: '20:00', slotDurationMinutes: 60 },
    ownerEmail: 'elite.electrical@mailinator.com',
  },

  // 8. SMP Electricals (Electrical Services)
  {
    name: 'SMP Electricals',
    slug: 'smp-electricals',
    category: 'general_maintenance',
    description:
      'Industrial and residential electrical switchgear, high-tension connections, transformer maintenance, and lighting distribution.',
    phone: '+919911100008',
    email: 'smpelectricals@mailinator.com',
    website: 'https://www.smpelectricals.com',
    city: 'Hyderabad',
    address: 'Kondapur Main Road, Hyderabad',
    rating: 4.7,
    reviewCount: 40,
    isVerified: true,
    yearsInOperation: 8,
    completedProjects: 115,
    teamSize: 20,
    cities: ['Hyderabad'],
    availability: true,
    whatsappNumber: '+919911100008',
    pricing: {
      type: 'Starting Service',
      startingPrice: 750,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.commercial[2],
    portfolio: [
      {
        title: 'Substation & Main Distribution Board Setup',
        description: 'Power backup and switchgear installation.',
        images: [MEDIA_CATALOG.commercial[2]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:00', end: '18:00', slotDurationMinutes: 60 },
    ownerEmail: 'smp.electricals@mailinator.com',
  },

  // 9. SmartNest Automation (Home Automation)
  {
    name: 'SmartNest Automation',
    slug: 'smartnest-automation',
    category: 'interior_design',
    description:
      'Smart home automation ecosystems, IoT lighting controls, automated motorized blinds, smart door locks, and voice-controlled multi-room audio.',
    phone: '+919911100009',
    email: 'smartnest@mailinator.com',
    website: 'https://www.smartnestautomation.com',
    city: 'Hyderabad',
    address: 'Gachibowli Stadium Road, Hyderabad',
    rating: 4.9,
    reviewCount: 65,
    isVerified: true,
    yearsInOperation: 6,
    completedProjects: 78,
    teamSize: 18,
    cities: ['Hyderabad', 'Bangalore'],
    availability: true,
    whatsappNumber: '+919911100009',
    pricing: {
      type: 'Per Room Package',
      startingPrice: 25000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.livingRooms[0],
    portfolio: [
      {
        title: 'Full Villa Apple HomeKit / Zigbee Automation',
        description: 'Touch screens and sensor-driven climate and mood lighting.',
        images: [MEDIA_CATALOG.livingRooms[0]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:30', end: '18:30', slotDurationMinutes: 60 },
    ownerEmail: 'smartnest.automation@mailinator.com',
  },

  // 10. Bright Lighting (Architectural Lighting)
  {
    name: 'Bright Lighting',
    slug: 'bright-lighting',
    category: 'interior_design',
    description:
      'Architectural lighting fixtures, COB spotlights, magnetic track systems, ambient LED profiles, and exterior landscape illumination design.',
    phone: '+919911100010',
    email: 'brightlighting@mailinator.com',
    website: 'https://www.brightlightingstudio.com',
    city: 'Hyderabad',
    address: 'Mega Hills Road, Madhapur, Hyderabad',
    rating: 4.8,
    reviewCount: 58,
    isVerified: true,
    yearsInOperation: 9,
    completedProjects: 92,
    teamSize: 22,
    cities: ['Hyderabad'],
    availability: true,
    whatsappNumber: '+919911100010',
    pricing: {
      type: 'Design & Supply Package',
      startingPrice: 35000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.livingRooms[4],
    portfolio: [
      {
        title: 'Architectural CCT Tunable Lighting Scheme',
        description: 'Dynamic circadian lighting fixtures for modern penthouses.',
        images: [MEDIA_CATALOG.livingRooms[4]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '10:00', end: '20:00', slotDurationMinutes: 60 },
    ownerEmail: 'bright.lighting@mailinator.com',
  },

  // 11. SolarGrid Energy (Solar Energy)
  {
    name: 'SolarGrid Energy',
    slug: 'solargrid-energy',
    category: 'general_maintenance',
    description:
      'On-grid and hybrid rooftop solar photovoltaic systems, net metering processing with DISCOMs, lithium battery storage, and solar water heating.',
    phone: '+919911100011',
    email: 'solargrid@mailinator.com',
    website: 'https://www.solargridenergy.in',
    city: 'Hyderabad',
    address: 'HITEC City Phase 2, Hyderabad',
    rating: 4.9,
    reviewCount: 71,
    isVerified: true,
    yearsInOperation: 7,
    completedProjects: 85,
    teamSize: 30,
    cities: ['Hyderabad', 'Bangalore', 'Chennai'],
    availability: true,
    whatsappNumber: '+919911100011',
    pricing: {
      type: 'Per kWp Installed',
      startingPrice: 58000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.exteriors[1],
    portfolio: [
      {
        title: '10kWp Gated Villa Rooftop Solar PV',
        description: 'Bi-facial panels with 25-year warranty.',
        images: [MEDIA_CATALOG.exteriors[1]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:00', end: '18:00', slotDurationMinutes: 60 },
    ownerEmail: 'solargrid.energy@mailinator.com',
  },

  // 12. SecureCam Technologies (CCTV / Security)
  {
    name: 'SecureCam Technologies',
    slug: 'securecam-technologies',
    category: 'general_maintenance',
    description:
      'AI-powered 4K IP CCTV surveillance, video door phones, biometric access control gates, and 24/7 central monitoring infrastructure.',
    phone: '+919911100012',
    email: 'securecam@mailinator.com',
    website: 'https://www.securecamtech.com',
    city: 'Hyderabad',
    address: 'Madhapur Main Road, Hyderabad',
    rating: 4.8,
    reviewCount: 63,
    isVerified: true,
    yearsInOperation: 10,
    completedProjects: 130,
    teamSize: 26,
    cities: ['Hyderabad'],
    availability: true,
    whatsappNumber: '+919911100012',
    pricing: {
      type: '4-Camera 4K Kit Installed',
      startingPrice: 18500,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.exteriors[0],
    portfolio: [
      {
        title: 'Integrated Perimeter AI Intrusion Detection',
        description: 'ColorVU night vision 4K surveillance for luxury estate.',
        images: [MEDIA_CATALOG.exteriors[0]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:00', end: '19:00', slotDurationMinutes: 60 },
    ownerEmail: 'securecam.tech@mailinator.com',
  },

  // 13. ChargePoint EV (EV Charging)
  {
    name: 'ChargePoint EV',
    slug: 'chargepoint-ev',
    category: 'general_maintenance',
    description:
      'Type-2 AC fast chargers and DC fast charging infrastructure for residential parking, villa garages, and commercial society bays.',
    phone: '+919911100013',
    email: 'chargepoint@mailinator.com',
    website: 'https://www.chargepointev.in',
    city: 'Hyderabad',
    address: 'Financial District, Hyderabad',
    rating: 4.9,
    reviewCount: 50,
    isVerified: true,
    yearsInOperation: 5,
    completedProjects: 64,
    teamSize: 24,
    cities: ['Hyderabad', 'Bangalore', 'Mumbai'],
    availability: true,
    whatsappNumber: '+919911100013',
    pricing: {
      type: '7.4kW Home Wallbox Installed',
      startingPrice: 42000,
      currency: 'INR',
    },
    logo: MEDIA_CATALOG.avatars.vendor,
    coverImage: MEDIA_CATALOG.exteriors[2],
    portfolio: [
      {
        title: 'Dual-Gun 22kW Commercial Community Charging Bay',
        description: 'RFID & App-enabled billing setup.',
        images: [MEDIA_CATALOG.exteriors[2]],
      },
    ],
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:00', end: '19:00', slotDurationMinutes: 60 },
    ownerEmail: 'chargepoint.ev@mailinator.com',
  },
];

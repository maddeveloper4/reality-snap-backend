export interface IAgentData {
  userEmail: string;
  licenseNumber: string;
  experienceYears: number;
  agencyName: string;
  specialization?: string;
  teamName: string;
  isAgencyLead: boolean;
  city: string;
  operatingLocalities: string[];
  rating: number;
  reviewCount: number;
  dealsClosed: number;
  isVerified: boolean;
  teamMembers: Array<{
    name: string;
    role: 'associate' | 'specialist' | 'junior_agent' | 'team_lead' | 'coordinator';
    phone: string;
    email: string;
    designation: string;
    dealsClosed: number;
  }>;
}

export const AGENTS_DATA: IAgentData[] = [
  // 1. Neha Sharma (Residential Sales Specialist - Featured)
  {
    userEmail: 'neha.sharma@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2022-0941',
    experienceYears: 12,
    agencyName: 'RealitySnap Premier Realty',
    specialization: 'Residential Sales',
    teamName: 'Sharma Luxury Residential Desk',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Mega Hills', 'Madhapur', 'Gachibowli', 'HITEC City', 'Financial District', 'Kondapur'],
    rating: 4.9,
    reviewCount: 88,
    dealsClosed: 280,
    isVerified: true,
    teamMembers: [
      {
        name: 'Pooja Varma',
        role: 'specialist',
        phone: '+919876543211',
        email: 'pooja.varma@mailinator.com',
        designation: 'Senior Villa Specialist',
        dealsClosed: 45,
      },
      {
        name: 'Vikas Rao',
        role: 'associate',
        phone: '+919876543212',
        email: 'vikas.rao@mailinator.com',
        designation: 'Client Relationship Executive',
        dealsClosed: 28,
      },
    ],
  },
  {
    userEmail: 'agent@mailinator.com', // Alias to Neha Sharma for default demo agent
    licenseNumber: 'RERA-TS-AGT-2022-0941',
    experienceYears: 12,
    agencyName: 'RealitySnap Premier Realty',
    specialization: 'Residential Sales',
    teamName: 'Sharma Luxury Residential Desk',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Mega Hills', 'Madhapur', 'Gachibowli', 'HITEC City', 'Financial District'],
    rating: 4.9,
    reviewCount: 88,
    dealsClosed: 280,
    isVerified: true,
    teamMembers: [
      {
        name: 'Pooja Varma',
        role: 'specialist',
        phone: '+919876543211',
        email: 'pooja.varma@mailinator.com',
        designation: 'Senior Villa Specialist',
        dealsClosed: 45,
      },
    ],
  },

  // 2. Jason Shaw
  {
    userEmail: 'jason.shaw@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2020-0412',
    experienceYears: 10,
    agencyName: 'Shaw International Properties',
    specialization: 'Luxury Villas & Penthouses',
    teamName: 'Gated Villa & Penthouse Group',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Mega Hills', 'Madhapur', 'Jubilee Hills', 'Kokapet'],
    rating: 4.8,
    reviewCount: 65,
    dealsClosed: 195,
    isVerified: true,
    teamMembers: [
      {
        name: 'Ryan Mathew',
        role: 'associate',
        phone: '+919876543213',
        email: 'ryan.mathew@mailinator.com',
        designation: 'Associate Broker',
        dealsClosed: 32,
      },
    ],
  },

  // 3. Sanjay Kumar
  {
    userEmail: 'sanjay.kumar@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2019-0188',
    experienceYears: 14,
    agencyName: 'Apex Capital Advisory',
    specialization: 'Commercial & Institutional',
    teamName: 'Commercial & Institutional Desk',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['HITEC City', 'Financial District', 'Gachibowli', 'Madhapur'],
    rating: 4.9,
    reviewCount: 72,
    dealsClosed: 310,
    isVerified: true,
    teamMembers: [],
  },

  // 4. Julia Joseph
  {
    userEmail: 'julia.joseph@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2021-0655',
    experienceYears: 8,
    agencyName: 'Joseph Real Estate Solutions',
    specialization: 'Urban High-Rise Living',
    teamName: 'Urban High-Rise Living Team',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Madhapur', 'Mega Hills', 'Kondapur', 'Gachibowli'],
    rating: 4.7,
    reviewCount: 54,
    dealsClosed: 145,
    isVerified: true,
    teamMembers: [],
  },

  // 5. Harry Nelson
  {
    userEmail: 'harry.nelson@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2018-0321',
    experienceYears: 15,
    agencyName: 'Nelson & Associates Asset Partners',
    specialization: 'Auctions & Distressed Assets',
    teamName: 'Auctions & Foreclosures Advisory',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Kokapet', 'Gachibowli', 'Financial District', 'Shankarpally'],
    rating: 4.9,
    reviewCount: 94,
    dealsClosed: 340,
    isVerified: true,
    teamMembers: [],
  },

  // 6. David Murphy
  {
    userEmail: 'david.murphy@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2020-0789',
    experienceYears: 11,
    agencyName: 'Murphy Plot & Land Consultants',
    specialization: 'Plots & Land Acquisition',
    teamName: 'Land & Development Acquisition Desk',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Shankarpally', 'Kokapet', 'Tellapur', 'Mokila'],
    rating: 4.8,
    reviewCount: 60,
    dealsClosed: 210,
    isVerified: true,
    teamMembers: [],
  },

  // 7. Gaurav Kumar
  {
    userEmail: 'gaurav.kumar@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2022-1102',
    experienceYears: 7,
    agencyName: 'Gaurav Realty Advisory',
    specialization: 'Corporate Relocations & Rentals',
    teamName: 'Corporate Rental & Relocation Specialist',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Gachibowli', 'HITEC City', 'Kondapur', 'Madhapur'],
    rating: 4.8,
    reviewCount: 49,
    dealsClosed: 165,
    isVerified: true,
    teamMembers: [],
  },

  // 8. Aditi Singh
  {
    userEmail: 'aditi.singh@mailinator.com',
    licenseNumber: 'RERA-TS-AGT-2023-0144',
    experienceYears: 6,
    agencyName: 'Singh Luxury Portfolios',
    specialization: 'Luxury New Developments',
    teamName: 'New Developments & Pre-Launch Desk',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Mega Hills', 'Madhapur', 'Financial District', 'Kondapur'],
    rating: 4.8,
    reviewCount: 42,
    dealsClosed: 120,
    isVerified: true,
    teamMembers: [],
  },
];

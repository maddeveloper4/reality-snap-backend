export interface IAgentData {
  userEmail: string;
  licenseNumber: string;
  experienceYears: number;
  agencyName: string;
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
  // 1. Rajesh Malhotra (Lead Broker, Hyderabad)
  {
    userEmail: 'agent@demo.com',
    licenseNumber: 'RERA-TS-AGT-2021-0842',
    experienceYears: 18,
    agencyName: 'Prime Landmark Realty & Advisory',
    teamName: 'Malhotra Luxury Group',
    isAgencyLead: true,
    city: 'Hyderabad',
    operatingLocalities: ['Financial District', 'Jubilee Hills', 'Gachibowli', 'Kokapet', 'Madhapur'],
    rating: 4.9,
    reviewCount: 78,
    dealsClosed: 342,
    isVerified: true,
    teamMembers: [
      {
        name: 'Arjun Nambiar',
        role: 'team_lead',
        phone: '+919820112233',
        email: 'arjun.nambiar@primelandmark.com',
        designation: 'VP - High Net Worth Accounts',
        dealsClosed: 110,
      },
      {
        name: 'Deepika Reddy',
        role: 'specialist',
        phone: '+919820223344',
        email: 'deepika.reddy@primelandmark.com',
        designation: 'Senior Gated Communities Consultant',
        dealsClosed: 68,
      },
      {
        name: 'Kavita Menon',
        role: 'coordinator',
        phone: '+919820334455',
        email: 'kavita.menon@primelandmark.com',
        designation: 'Client Relationship Manager',
        dealsClosed: 25,
      },
    ],
  },

  // 2. Natasha Mehta (Sotheby's Luxury Specialist, Mumbai)
  {
    userEmail: 'natasha.mehta@sothebysrealty.in',
    licenseNumber: 'MAHARERA-A51900014298',
    experienceYears: 14,
    agencyName: "India Sotheby's International Realty",
    teamName: 'South Mumbai Private Client Team',
    isAgencyLead: true,
    city: 'Mumbai',
    operatingLocalities: ['Worli', 'Bandra West', 'Bandra Kurla Complex', 'Lower Parel', 'Juhu'],
    rating: 5.0,
    reviewCount: 92,
    dealsClosed: 215,
    isVerified: true,
    teamMembers: [
      {
        name: 'Farhan Contractor',
        role: 'specialist',
        phone: '+919820445566',
        email: 'farhan.contractor@sothebysrealty.in',
        designation: 'Director - Ultra Luxury Condominiums',
        dealsClosed: 82,
      },
      {
        name: 'Simran Khurana',
        role: 'associate',
        phone: '+919820556677',
        email: 'simran.khurana@sothebysrealty.in',
        designation: 'Senior Luxury Associate',
        dealsClosed: 44,
      },
    ],
  },

  // 3. Priya Sundaram (Bangalore Prime Properties)
  {
    userEmail: 'priya.sundaram@primeproperties.com',
    licenseNumber: 'KARERA-AGT-2019-00129',
    experienceYears: 12,
    agencyName: 'Bengaluru Prime Properties LLP',
    teamName: 'East Bangalore Residential Desk',
    isAgencyLead: true,
    city: 'Bengaluru',
    operatingLocalities: ['Whitefield', 'Indiranagar', 'Koramangala', 'Sarjapur Road', 'Hebbal'],
    rating: 4.8,
    reviewCount: 64,
    dealsClosed: 185,
    isVerified: true,
    teamMembers: [
      {
        name: 'Venkatesh Prasad',
        role: 'specialist',
        phone: '+919845112233',
        email: 'venkatesh.prasad@primeproperties.com',
        designation: 'Tech Corridor Land Specialist',
        dealsClosed: 74,
      },
    ],
  },
];

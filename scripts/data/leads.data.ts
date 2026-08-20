export interface ILeadData {
  name: string;
  email: string;
  phone: string;
  message: string;
  status: 'new' | 'contacted' | 'qualified' | 'closed' | 'rejected';
  propertySlug?: string;
  projectSlug?: string;
  assignedToEmail: string;
  buyerEmail?: string;
  city: string;
  locality: string;
  notes?: string;
  isMarketplaceEligible?: boolean;
  price?: number;
}

export const LEADS_DATA: ILeadData[] = [
  // 1. High intent lead on Prestige High Fields
  {
    name: 'Rahul Sen',
    email: 'buyer@demo.com',
    phone: '+919830054321',
    message: 'Interested in ready-to-move 3BHK East-facing flat in Tower 7. Looking to close within 30 days with 80% bank loan.',
    status: 'qualified',
    projectSlug: 'prestige-high-fields',
    assignedToEmail: 'agent@demo.com',
    buyerEmail: 'buyer@demo.com',
    city: 'Hyderabad',
    locality: 'Financial District',
    notes: 'Buyer has visited site and pre-approved loan with HDFC. Negotiating final registration and car parking package.',
    isMarketplaceEligible: true,
    price: 24500000,
  },

  // 2. Lead on Jubilee Hills Gated Villa
  {
    name: 'Rohan Chawla',
    email: 'rohan.chawla@venturecapital.com',
    phone: '+919820066778',
    message: 'Requesting a private video walkthrough and architectural blueprint for the 5BHK Jubilee Hills villa.',
    status: 'contacted',
    propertySlug: 'architectural-masterpiece-5bhk-gated-villa-jubilee-hills',
    assignedToEmail: 'agent@demo.com',
    buyerEmail: 'rohan.chawla@venturecapital.com',
    city: 'Hyderabad',
    locality: 'Jubilee Hills',
    notes: 'Client requested title deeds and structural stability certificate before scheduling in-person visit next Saturday.',
    isMarketplaceEligible: false,
    price: 165000000,
  },

  // 3. Lead on The Camellias Super-Luxury Residence
  {
    name: 'Ananya Rao',
    email: 'ananya.rao@gmail.com',
    phone: '+919849088776',
    message: 'Inquiring about 4BHK Sky Residences on higher floors with Arnold Palmer golf view.',
    status: 'new',
    projectSlug: 'dlf-the-camellias',
    assignedToEmail: 'dlf.sales@demo.com',
    buyerEmail: 'ananya.rao@gmail.com',
    city: 'Gurgaon',
    locality: 'Golf Course Road',
    notes: 'Inquiry received via online portal. High net worth NRI profile.',
    isMarketplaceEligible: true,
    price: 280000000,
  },

  // 4. Commercial Lease Inquiry in BKC
  {
    name: 'Sneha Kapoor',
    email: 'sneha.kapoor@techcorp.in',
    phone: '+919818822334',
    message: 'Looking for Grade-A plug & play office floor for 50-60 employees in BKC from April 1st.',
    status: 'qualified',
    propertySlug: 'grade-a-plug-and-play-corporate-office-suite-bkc-mumbai',
    assignedToEmail: 'natasha.mehta@sothebysrealty.in',
    buyerEmail: 'sneha.kapoor@techcorp.in',
    city: 'Mumbai',
    locality: 'Bandra Kurla Complex',
    notes: 'Inspection scheduled for Thursday 3 PM with facilities director.',
    isMarketplaceEligible: false,
    price: 950000,
  },
];

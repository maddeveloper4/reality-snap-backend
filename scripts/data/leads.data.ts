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
  // 1. High intent lead on Luxurious Serenity Villa
  {
    name: 'Rohit Sharma',
    email: 'rohit.sharma@mailinator.com',
    phone: '+919888800001',
    message: 'Interested in Luxurious Serenity Villa in Mega Hills. Would like to schedule an in-person site visit this Saturday.',
    status: 'qualified',
    propertySlug: 'luxurious-serenity-villa-mega-hills-madhapur',
    assignedToEmail: 'neha.sharma@mailinator.com',
    buyerEmail: 'rohit.sharma@mailinator.com',
    city: 'Hyderabad',
    locality: 'Madhapur',
    notes: 'Buyer is pre-approved for bank financing with State Bank of India. High intent.',
    isMarketplaceEligible: true,
    price: 37500000,
  },

  // 2. Lead on Metropolitan Haven
  {
    name: 'Priya Reddy',
    email: 'priya.reddy@mailinator.com',
    phone: '+919888800002',
    message: 'Requesting 3D floor plan layout and video walkthrough for Metropolitan Haven.',
    status: 'contacted',
    propertySlug: 'metropolitan-haven-mega-hills-madhapur',
    assignedToEmail: 'neha.sharma@mailinator.com',
    buyerEmail: 'priya.reddy@mailinator.com',
    city: 'Hyderabad',
    locality: 'Madhapur',
    notes: 'Client requested info on maintenance charges and possession timeline.',
    isMarketplaceEligible: false,
    price: 37500000,
  },

  // 3. Lead on Modern 2 BHK Flat in Gachibowli (Rental)
  {
    name: 'Arun Kumar',
    email: 'arun.kumar@mailinator.com',
    phone: '+919888800003',
    message: 'Looking to rent 2 BHK in Gachibowli from 1st of next month. Working at Amazon HITEC City.',
    status: 'qualified',
    propertySlug: 'modern-2-bhk-flat-gachibowli-for-rent',
    assignedToEmail: 'gaurav.kumar@mailinator.com',
    buyerEmail: 'arun.kumar@mailinator.com',
    city: 'Hyderabad',
    locality: 'Gachibowli',
    notes: 'Tenant verification documents verified.',
    isMarketplaceEligible: false,
    price: 45000,
  },

  // 4. Commercial Lease Inquiry in HITEC City
  {
    name: 'Rahul Sen',
    email: 'buyer@mailinator.com',
    phone: '+919888800004',
    message: 'Looking for Grade-A plug & play office for 40 employees in HITEC City from next quarter.',
    status: 'qualified',
    propertySlug: 'commercial-office-space-hitec-city-for-rent',
    assignedToEmail: 'sanjay.kumar@mailinator.com',
    buyerEmail: 'buyer@mailinator.com',
    city: 'Hyderabad',
    locality: 'HITEC City',
    notes: 'Site visit scheduled for Thursday 2 PM with IT head.',
    isMarketplaceEligible: true,
    price: 120000,
  },
];

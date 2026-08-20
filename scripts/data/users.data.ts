import { MEDIA_CATALOG } from './media-catalog';

export interface IUserData {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'agent' | 'builder' | 'buyer' | 'vendor' | 'owner';
  phone: string;
  avatar: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  savedAddresses?: Array<{
    label: string;
    line1: string;
    locality: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }>;
}

export const USERS_DATA: IUserData[] = [
  // 1. Admin
  {
    name: 'Vikramaditya Singhania',
    email: 'admin@mailinator.com',
    password: 'Admin@123',
    role: 'admin',
    phone: '+919999900001',
    avatar: MEDIA_CATALOG.avatars.admin,
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Corporate HQ',
        line1: 'Tower 4, Level 18, CyberCity',
        locality: 'HITEC City',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500081',
        isDefault: true,
      },
    ],
  },

  // 2. Premium Real Estate Agents & Agency Leads
  {
    name: 'Rajesh Malhotra',
    email: 'agent@mailinator.com',
    password: 'Demo@123',
    role: 'agent',
    phone: '+919999900002',
    avatar: MEDIA_CATALOG.avatars.agents[0],
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Realty Office',
        line1: 'Bespoke Realty Suites, Road No 36',
        locality: 'Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500033',
        isDefault: true,
      },
    ],
  },
  {
    name: 'Natasha Mehta',
    email: 'natasha.mehta@mailinator.com',
    password: 'Demo@123',
    role: 'agent',
    phone: '+919999900003',
    avatar: MEDIA_CATALOG.avatars.agents[1],
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Luxury Desk',
        line1: 'Maker Maxity, North Avenue, BKC',
        locality: 'Bandra Kurla Complex',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400051',
        isDefault: true,
      },
    ],
  },
  {
    name: 'Priya Sundaram',
    email: 'priya.sundaram@mailinator.com',
    password: 'Demo@123',
    role: 'agent',
    phone: '+919999900004',
    avatar: MEDIA_CATALOG.avatars.agents[3],
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 3. Builders & Developers
  {
    name: 'Prestige Group Holdings',
    email: 'builder@mailinator.com',
    password: 'Demo@123',
    role: 'builder',
    phone: '+919999900005',
    avatar: MEDIA_CATALOG.avatars.builder,
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Registered Office',
        line1: 'Prestige Falcon Tower, Brunton Road',
        locality: 'MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560025',
        isDefault: true,
      },
    ],
  },
  {
    name: 'DLF Luxury Living',
    email: 'dlf.sales@mailinator.com',
    password: 'Demo@123',
    role: 'builder',
    phone: '+919999900006',
    avatar: MEDIA_CATALOG.avatars.builder,
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Sobha Developers Ltd',
    email: 'sobha.projects@mailinator.com',
    password: 'Demo@123',
    role: 'builder',
    phone: '+919999900007',
    avatar: MEDIA_CATALOG.avatars.builder,
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 4. Service Vendors
  {
    name: 'Apex Luxury Interiors',
    email: 'vendor@mailinator.com',
    password: 'Demo@123',
    role: 'vendor',
    phone: '+919999900008',
    avatar: MEDIA_CATALOG.avatars.vendor,
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Design Studio',
        line1: 'Plot 120, Film Nagar Main Road',
        locality: 'Film Nagar',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500096',
        isDefault: true,
      },
    ],
  },
  {
    name: 'LexJuris Property Legal Advisors',
    email: 'legal@mailinator.com',
    password: 'Demo@123',
    role: 'vendor',
    phone: '+919999900009',
    avatar: MEDIA_CATALOG.avatars.vendor,
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Studio Metaphor Architects',
    email: 'contact.metaphor@mailinator.com',
    password: 'Demo@123',
    role: 'vendor',
    phone: '+919999900010',
    avatar: MEDIA_CATALOG.avatars.vendor,
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 5. Verified Property Owners
  {
    name: 'Devendra Singhania',
    email: 'owner@mailinator.com',
    password: 'Demo@123',
    role: 'owner',
    phone: '+919999900011',
    avatar: MEDIA_CATALOG.avatars.buyers[2],
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Home',
        line1: 'Villa 14, Palm Meadows',
        locality: 'Whitefield',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560066',
        isDefault: true,
      },
    ],
  },
  {
    name: 'Meenakshi Iyer',
    email: 'meenakshi.iyer@mailinator.com',
    password: 'Demo@123',
    role: 'owner',
    phone: '+919999900012',
    avatar: MEDIA_CATALOG.avatars.buyers[1],
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 6. Active Buyers & Investors
  {
    name: 'Rahul Sen',
    email: 'buyer@mailinator.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919999900013',
    avatar: MEDIA_CATALOG.avatars.buyers[0],
    isEmailVerified: true,
    isPhoneVerified: true,
    savedAddresses: [
      {
        label: 'Residence',
        line1: 'Flat 402, Oakwood Enclave, Financial District',
        locality: 'Gachibowli',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500032',
        isDefault: true,
      },
    ],
  },
  {
    name: 'Ananya Rao',
    email: 'ananya.rao@mailinator.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919999900014',
    avatar: MEDIA_CATALOG.avatars.buyers[1],
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Sneha Kapoor',
    email: 'sneha.kapoor@mailinator.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919999900015',
    avatar: MEDIA_CATALOG.avatars.buyers[3],
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Rohan Chawla',
    email: 'rohan.chawla@mailinator.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919999900016',
    avatar: MEDIA_CATALOG.avatars.buyers[4],
    isEmailVerified: true,
    isPhoneVerified: true,
  },
];

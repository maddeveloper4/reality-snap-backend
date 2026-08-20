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
    email: 'admin@demo.com',
    password: 'Admin@123',
    role: 'admin',
    phone: '+919810011223',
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
    email: 'agent@demo.com',
    password: 'Demo@123',
    role: 'agent',
    phone: '+919820199881',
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
    email: 'natasha.mehta@sothebysrealty.in',
    password: 'Demo@123',
    role: 'agent',
    phone: '+919820244556',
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
    email: 'priya.sundaram@primeproperties.com',
    password: 'Demo@123',
    role: 'agent',
    phone: '+919845012345',
    avatar: MEDIA_CATALOG.avatars.agents[3],
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 3. Builders & Developers
  {
    name: 'Prestige Group Holdings',
    email: 'builder@demo.com',
    password: 'Demo@123',
    role: 'builder',
    phone: '+918025591080',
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
    email: 'dlf.sales@demo.com',
    password: 'Demo@123',
    role: 'builder',
    phone: '+911244332211',
    avatar: MEDIA_CATALOG.avatars.builder,
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Sobha Developers Ltd',
    email: 'sobha.projects@demo.com',
    password: 'Demo@123',
    role: 'builder',
    phone: '+918049320000',
    avatar: MEDIA_CATALOG.avatars.builder,
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 4. Service Vendors
  {
    name: 'Apex Luxury Interiors',
    email: 'vendor@demo.com',
    password: 'Demo@123',
    role: 'vendor',
    phone: '+919876543210',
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
    email: 'legal@lexjuris.in',
    password: 'Demo@123',
    role: 'vendor',
    phone: '+919811223344',
    avatar: MEDIA_CATALOG.avatars.vendor,
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Studio Metaphor Architects',
    email: 'contact@metaphorarch.com',
    password: 'Demo@123',
    role: 'vendor',
    phone: '+919840998877',
    avatar: MEDIA_CATALOG.avatars.vendor,
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 5. Verified Property Owners
  {
    name: 'Devendra Singhania',
    email: 'owner@demo.com',
    password: 'Demo@123',
    role: 'owner',
    phone: '+919821034567',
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
    email: 'meenakshi.iyer@gmail.com',
    password: 'Demo@123',
    role: 'owner',
    phone: '+919840112233',
    avatar: MEDIA_CATALOG.avatars.buyers[1],
    isEmailVerified: true,
    isPhoneVerified: true,
  },

  // 6. Active Buyers & Investors
  {
    name: 'Rahul Sen',
    email: 'buyer@demo.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919830054321',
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
    email: 'ananya.rao@gmail.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919849088776',
    avatar: MEDIA_CATALOG.avatars.buyers[1],
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Sneha Kapoor',
    email: 'sneha.kapoor@techcorp.in',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919818822334',
    avatar: MEDIA_CATALOG.avatars.buyers[3],
    isEmailVerified: true,
    isPhoneVerified: true,
  },
  {
    name: 'Rohan Chawla',
    email: 'rohan.chawla@venturecapital.com',
    password: 'Demo@123',
    role: 'buyer',
    phone: '+919820066778',
    avatar: MEDIA_CATALOG.avatars.buyers[4],
    isEmailVerified: true,
    isPhoneVerified: true,
  },
];

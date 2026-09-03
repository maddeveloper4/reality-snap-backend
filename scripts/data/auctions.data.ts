import { MEDIA_CATALOG } from './media-catalog';

export interface IAuctionData {
  title: string;
  propertySlug: string; // Associated property
  startingBid: number;
  reservePrice: number;
  minBidIncrement: number;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  startTime: Date;
  endTime: Date;
  terms: string;
  brochureUrl: string;
  images: string[];
  documents: Array<{ name: string; url: string }>;
  bankDetails?: {
    name: string;
    branch?: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
  };
}

const now = new Date();
const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
const pastOneDay = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);

export const AUCTIONS_DATA: IAuctionData[] = [
  // 1. Live Bank Foreclosure E-Auction: 4BHK Villa Kokapet
  {
    title: 'Live Bank Foreclosure E-Auction: 4BHK Villa Kokapet',
    propertySlug: '4bhk-luxury-villa-auction-kokapet',
    startingBid: 35000000,
    reservePrice: 42000000,
    minBidIncrement: 500000,
    status: 'active',
    startTime: pastOneDay,
    endTime: inThreeDays,
    terms:
      'Certified Bank Auction under SARFAESI Act. Earnest Money Deposit (EMD) of 10% required before participating. Successful highest bidder must deposit 25% within 24 hours of closing. Clean title verified by DRT.',
    brochureUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    images: [MEDIA_CATALOG.exteriors[0], MEDIA_CATALOG.livingRooms[0]],
    documents: [
      { name: 'SARFAESI Auction Notice', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { name: 'Legal Title Clear Certificate', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    bankDetails: {
      name: 'State Bank of India',
      branch: 'Secunderabad Circle',
      contactPerson: 'Mr. Rajesh Kumar',
      phone: '+91 40 2789 1234',
      email: 'recovery.hyd@statebankofindia.com',
    },
  },

  // 2. Upcoming E-Auction: 2 BHK Apartment Gachibowli
  {
    title: 'Upcoming E-Auction: 2 BHK Apartment Gachibowli',
    propertySlug: '2-bhk-apartment-auction-gachibowli',
    startingBid: 7500000,
    reservePrice: 9500000,
    minBidIncrement: 100000,
    status: 'upcoming',
    startTime: tomorrow,
    endTime: inSevenDays,
    terms:
      'Institutional distress asset sale. Pre-registration KYC and proof of funds mandatory. EMD of 10% required. Full handover within 30 days of auction clearance.',
    brochureUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    images: [MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.livingRooms[1]],
    documents: [
      { name: 'Auction Rulebook & Bidding Guide', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { name: 'DRT Verification Certificate', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    bankDetails: {
      name: 'Bank of Baroda',
      branch: 'Gachibowli Financial District',
      contactPerson: 'Ms. Anita Sharma',
      phone: '+91 40 2311 5678',
      email: 'sam.hyd@bankofbaroda.com',
    },
  },

  // 3. Institutional Land Auction: Residential Plot Shankarpally
  {
    title: 'Institutional Land Auction: Residential Plot Shankarpally',
    propertySlug: 'residential-plot-auction-shankarpally',
    startingBid: 3500000,
    reservePrice: 4500000,
    minBidIncrement: 50000,
    status: 'upcoming',
    startTime: inThreeDays,
    endTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
    terms:
      'Clear title HMDA and RERA verified residential plot under bank e-auction. All boundary pillars and physical demarcation complete.',
    brochureUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    images: [MEDIA_CATALOG.exteriors[7], MEDIA_CATALOG.floorPlans[0]],
    documents: [
      { name: 'Asset Valuation Report', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { name: 'Title Search 30-Year Report', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    bankDetails: {
      name: 'Canara Bank',
      branch: 'Banjara Hills Recovery Hub',
      contactPerson: 'Mr. P. Venkat Rao',
      phone: '+91 40 2335 9012',
      email: 'cbhyd.recovery@canarabank.com',
    },
  },
];

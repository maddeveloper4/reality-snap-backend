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
}

const now = new Date();
const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
const pastThreeDays = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
const pastOneDay = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);

export const AUCTIONS_DATA: IAuctionData[] = [
  // 1. Active Live Auction: Jubilee Hills Luxury Villa Distress Sale
  {
    title: 'Live Bank Foreclosure E-Auction: 5BHK Gated Villa in Jubilee Hills',
    propertySlug: 'architectural-masterpiece-5bhk-gated-villa-jubilee-hills',
    startingBid: 98000000,
    reservePrice: 125000000,
    minBidIncrement: 500000,
    status: 'active',
    startTime: pastOneDay,
    endTime: inThreeDays,
    terms:
      'Certified Bank Auction under SARFAESI Act. Earnest Money Deposit (EMD) of 10% required before participating. Successful highest bidder must deposit 25% within 24 hours of closing. Clean title verified by DRT.',
    brochureUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    images: [MEDIA_CATALOG.exteriors[0], MEDIA_CATALOG.livingRooms[1], MEDIA_CATALOG.bedrooms[1]],
    documents: [
      { name: 'SARFAESI Auction Notice', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { name: 'Legal Title Clear Certificate', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
  },

  // 2. Upcoming Auction: Arabian Sea Facing Penthouse at Worli
  {
    title: 'High-Value Asset Auction: Sea-Facing Sky Residence at Lodha World View',
    propertySlug: 'iconic-arabian-sea-facing-4bhk-lodha-world-view-worli',
    startingBid: 195000000,
    reservePrice: 230000000,
    minBidIncrement: 1000000,
    status: 'upcoming',
    startTime: tomorrow,
    endTime: inSevenDays,
    terms:
      'Exclusive high-net-worth real estate e-auction. Pre-registration KYC and proof of funds mandatory. Winner receives priority registration and interior styling voucher worth ₹15 Lakhs.',
    brochureUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    images: [MEDIA_CATALOG.livingRooms[3], MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.bathrooms[0]],
    documents: [
      { name: 'Auction Rulebook & Bidding Guide', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
  },

  // 3. Upcoming Commercial Parcel Auction in BKC
  {
    title: 'Prime Commercial Office Floor (4,500 sq.ft) in BKC Mumbai',
    propertySlug: 'grade-a-plug-and-play-corporate-office-suite-bkc-mumbai',
    startingBid: 68000000,
    reservePrice: 85000000,
    minBidIncrement: 500000,
    status: 'upcoming',
    startTime: inThreeDays,
    endTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
    terms:
      'Grade-A corporate floor plate under institutional disposal. All fixtures, HVAC systems, and server infrastructure included.',
    brochureUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    images: [MEDIA_CATALOG.commercial[0], MEDIA_CATALOG.commercial[1], MEDIA_CATALOG.commercial[2]],
    documents: [
      { name: 'Asset Valuation Report', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
  },
];

import { MEDIA_CATALOG } from './media-catalog';

export interface IArticleData {
  title: string;
  slug: string;
  content: string;
  summary: string;
  coverImage: string;
  category: 'news' | 'buying_guide' | 'market_trends' | 'magazine_edition';
  authorEmail: string;
  status: 'draft' | 'published';
  isFeatured: boolean;
  views: number;
  publishedAt: Date;
}

export const ARTICLES_DATA: IArticleData[] = [
  // 1. High Growth Corridors Market Trend
  {
    title: 'Top Real Estate Investment Corridors in 2026: Hyderabad, Bengaluru & Mumbai Compared',
    slug: 'top-real-estate-investment-corridors-in-2026-hyderabad-bengaluru-mumbai',
    summary:
      'A deep dive into infrastructure-led property appreciation across Kokapet Neopolis, North Bengaluru Airport corridor, and Mumbai Coastal Road extensions.',
    content: `
# Top Real Estate Investment Corridors in 2026

India's prime residential and commercial real estate markets are witnessing unprecedented capital infusion, propelled by mega infrastructure milestones including the Mumbai Coastal Road, Hyderabad Metro Phase 2, and the Bengaluru Suburban Rail Project.

### 1. Hyderabad: The Golden Triangle of Kokapet, Tellapur & Neopolis
With floor space index (FSI) relaxations and Grade-A tech parks expanding towards Neopolis, micro-markets like Kokapet have recorded a 14.8% CAGR over the last 36 months. High-rise developments with world-class clubhouses and Disney-themed enclaves are commanding high investor interest.

### 2. Bengaluru: North Airport Corridor & Whitefield Metro Connectivity
The completion of the Purple Line extension and rapid progress on the Blue Line to Kempegowda International Airport has transformed Hebbal and Bagalur into high-yield rental hotspots.

### 3. Mumbai: Worli & Bandra West Super-Luxury Resilience
Bespoke residences overlooking the Arabian Sea continue to outperform broader inflation, driven by CXOs, startup founders, and global NRI families seeking generational assets.

### Key Takeaways for Homebuyers:
- Prioritize developers with 100% RERA compliance and zero debt exposure.
- Target projects offering integrated lifestyle ecosystems and IGBC Green Platinum certifications.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[0],
    category: 'market_trends',
    authorEmail: 'admin@mailinator.com',
    status: 'published',
    isFeatured: true,
    views: 8940,
    publishedAt: new Date('2026-01-15'),
  },

  // 2. Legal Verification Guide
  {
    title: 'The Essential Home Buyer Legal Checklist: From Encumbrance Certificates to RERA Verification',
    slug: 'the-essential-home-buyer-legal-checklist-encumbrance-to-rera',
    summary:
      'Avoid costly legal pitfalls. Here is the step-by-step guide to verifying 30-year title deeds, sanctioned building plans, and Occupancy Certificates (OC).',
    content: `
# The Essential Home Buyer Legal Checklist

Purchasing a home is one of the largest financial decisions of a lifetime. Conducting thorough due diligence ensures your hard-earned wealth is completely safeguarded.

### Step 1: 30-Year Search Report & Encumbrance Certificate (Form 15)
An Encumbrance Certificate (EC) issued by the Sub-Registrar’s Office confirms that the property is free from any existing mortgages, legal disputes, or third-party liabilities.

### Step 2: RERA Project Registration Check
Verify the project registration number on your state's official RERA portal (e.g., TS RERA, MahaRERA, Karnataka RERA). Cross-check the sanctioned architectural plans, escrow account details, and completion timeline.

### Step 3: Occupancy Certificate (OC) vs Commencment Certificate (CC)
Never take possession of a ready property without a valid Occupancy Certificate issued by the municipal corporation (e.g., GHMC, BBMP, BMC). Living without an OC exposes homeowners to disconnection of municipal water and electricity supplies.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[1],
    category: 'buying_guide',
    authorEmail: 'legal@mailinator.com',
    status: 'published',
    isFeatured: true,
    views: 12500,
    publishedAt: new Date('2026-02-01'),
  },

  // 3. Interior Design Trends
  {
    title: 'Japandi & Warm Minimalism: Top Interior Design Trends Transforming Modern Apartments',
    slug: 'japandi-and-warm-minimalism-interior-design-trends-2026',
    summary:
      'Discover how blending Japanese functional simplicity with Scandinavian warm textures is redefining contemporary urban interiors.',
    content: `
# Japandi & Warm Minimalism for Urban Homes

The Japandi design philosophy merges Scandinavian *hygge* (comfort and coziness) with Japanese *wabi-sabi* (finding beauty in imperfection and organic textures).

### Elements of Japandi Interiors:
1. **Neutral & Earthy Palettes**: Warm beiges, soft terracottas, and sage greens.
2. **Organic Materials**: Light oak veneers, fluted acoustic panels, linen curtains, and matte stone countertops.
3. **Clutter-Free Functionality**: Hidden modular storage with integrated touch-to-open German fittings.
4. **Biophilic Lighting**: Dimmable warm architectural lighting mirroring natural daylight cycles.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[2],
    category: 'magazine_edition',
    authorEmail: 'vendor@mailinator.com',
    status: 'published',
    isFeatured: false,
    views: 6720,
    publishedAt: new Date('2026-02-10'),
  },

  // 4. Biophilic Architecture
  {
    title: 'Biophilic Architecture & Net-Zero Homes: How Sustainable Design Saves 30% Energy',
    slug: 'biophilic-architecture-and-net-zero-homes-energy-savings',
    summary:
      'How solar rooftop grids, rainwater harvesting, double-glazed low-E glass, and cross-ventilation cut maintenance bills while enhancing wellness.',
    content: `
# Biophilic Architecture & Net-Zero Homes

Modern sustainable developments are transforming how we interact with our living spaces. IGBC Gold and LEED Platinum certified towers reduce carbon footprints while substantially lowering lifetime maintenance outlays.

### Core Pillars of Green Homes:
- **Low-E Glazing**: Reflects infrared heat while admitting 80% natural daylight.
- **Onsite Solar Harvesting**: Common area lighting and EV charging powered by solar PV micro-grids.
- **Greywater Recycling**: 100% STP treated water utilized for landscape drip irrigation and toilet flushing.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[3],
    category: 'news',
    authorEmail: 'contact.metaphor@mailinator.com',
    status: 'published',
    isFeatured: false,
    views: 5400,
    publishedAt: new Date('2026-02-14'),
  },
];

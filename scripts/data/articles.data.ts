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
  // 1. How to Stage Your Home for a Quick Sale (Digital/PDF Magazine Spotlight)
  {
    title: 'How to Stage Your Home for a Quick Sale',
    slug: 'how-to-stage-your-home-for-a-quick-sale',
    summary:
      'Proven staging strategies that maximize your home’s perceived value, create memorable open-house impressions, and accelerate time-to-close.',
    content: `
# How to Stage Your Home for a Quick Sale

Staging is more than just decluttering; it is the art of creating an emotional connection between the buyer and your property from the moment they step through the door.

### 1. Maximize Curb Appeal and First Impressions
Your entryway sets the tone. Repaint the front door, ensure bright warm lighting at the entrance, and place lush potted greens near the foyer.

### 2. Declutter and Depersonalize
Allow potential buyers to visualize their own lifestyle in the home. Pack away personal photo frames, excessive bric-a-brac, and clear kitchen countertops completely except for a minimalist coffee machine or fruit bowl.

### 3. Emphasize Natural Light & Biophilic Airflow
Open all sheer curtains, clean window panes, and replace bulbs with 3000K warm white LEDs to make every room feel twice as expansive.

### 4. Create Distinct Functional Zones
Whether it's a cozy reading corner with a comfortable armchair or a dedicated work-from-home desk setup, highlight the versatility of every square foot.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[0],
    category: 'magazine_edition',
    authorEmail: 'admin@mailinator.com',
    status: 'published',
    isFeatured: true,
    views: 14200,
    publishedAt: new Date('2026-02-15'),
  },

  // 2. Top 10 Home Buying Mistakes to Avoid
  {
    title: 'Top 10 Home Buying Mistakes to Avoid',
    slug: 'top-10-home-buying-mistakes-to-avoid',
    summary:
      'From skipping 30-year title searches to underestimating maintenance fees, avoid the critical errors first-time and experienced buyers make.',
    content: `
# Top 10 Home Buying Mistakes to Avoid

Buying real estate is a monumental financial decision. Steering clear of common traps ensures your investment remains secure and appreciates steadily.

### 1. Skipping Comprehensive RERA Due Diligence
Always check the RERA portal for sanctioned floor plans, registered encumbrances, and verified completion milestones before paying booking deposits.

### 2. Ignoring Undivided Share of Land (UDS) & Carpet Area
Focus on carpet area rather than super-built-up marketing figures to understand true usable square footage.

### 3. Failing to Get Mortgage Pre-Approval
Knowing your exact debt-to-income limits helps negotiate with sellers with complete confidence.

### 4. Overlooking Micro-Market Infrastructure Pipelines
Evaluate upcoming metro stations, flyovers, and water supply augmentations in your micro-market.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[1],
    category: 'buying_guide',
    authorEmail: 'admin@mailinator.com',
    status: 'published',
    isFeatured: true,
    views: 11800,
    publishedAt: new Date('2026-02-01'),
  },

  // 3. 5 Tips for First-Time Home Sellers
  {
    title: '5 Tips for First-Time Home Sellers',
    slug: '5-tips-for-first-time-home-sellers',
    summary:
      'Strategic pricing, professional photography, digital staging, and legal readiness to secure maximum value in today’s dynamic property market.',
    content: `
# 5 Tips for First-Time Home Sellers

Selling your first property requires clear market positioning and meticulous preparation.

### Tip 1: Price Strategically from Day One
Avoid overpricing based on emotional attachment. Comparative Market Analysis (CMA) reveals actual recent transactions in your society.

### Tip 2: Invest in High-Resolution Visuals & Virtual Tours
Listings featuring 4K video walkthroughs and 3D virtual tours receive up to 300% more verified buyer inquiries.

### Tip 3: Assemble All Documentation in Advance
Prepare your Sale Deed, Khata / Patta Certificate, Latest Tax Receipts, and Encumbrance Certificate beforehand to expedite deal closing.

### Tip 4: Address Minor Repairs Proactively
Fix leaking faucets, squeaky door hinges, and apply a fresh neutral coat of paint.

### Tip 5: Partner with a Certified Local Real Estate Specialist
A top agent in your micro-market brings qualified buyers, negotiates optimal terms, and coordinates escrow smoothly.
    `,
    coverImage: MEDIA_CATALOG.articleCovers[2],
    category: 'market_trends',
    authorEmail: 'admin@mailinator.com',
    status: 'published',
    isFeatured: true,
    views: 9640,
    publishedAt: new Date('2026-01-20'),
  },
];

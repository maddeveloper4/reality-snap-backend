require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Property = require('./models/Property');
const Vendor = require('./models/Vendor');
const Project = require('./models/Project');
const Builder = require('./models/Builder');
const Magazine = require('./models/Magazine');
const Auction = require('./models/Auction');
const Subscription = require('./models/Subscription');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await Promise.all([
      User.deleteMany({}), Property.deleteMany({}), Vendor.deleteMany({}),
      Project.deleteMany({}), Builder.deleteMany({}), Magazine.deleteMany({}),
      Auction.deleteMany({}), Subscription.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // ===== USERS (matching demo login buttons in .env) =====
    const buyer = await User.create({
      name: 'Demo Buyer', email: process.env.DEMO_BUYER_EMAIL || 'buyer@demo.com',
      phone: '+919876543210', password: process.env.DEMO_BUYER_PASSWORD || 'Demo@123',
      role: 'buyer', isEmailVerified: true, isPhoneVerified: true, isActive: true,
      preferences: { language: 'en', theme: 'system', notifications: { email: true, sms: true, push: true, whatsapp: true } },
    });

    const agent = await User.create({
      name: 'Demo Agent', email: process.env.DEMO_AGENT_EMAIL || 'agent@demo.com',
      phone: '+919876543211', password: process.env.DEMO_AGENT_PASSWORD || 'Demo@123',
      role: 'agent', isEmailVerified: true, isPhoneVerified: true, isActive: true,
    });

    const admin = await User.create({
      name: 'Demo Admin', email: process.env.DEMO_ADMIN_EMAIL || 'admin@demo.com',
      phone: '+919876543212', password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@123',
      role: 'admin', isEmailVerified: true, isPhoneVerified: true, isActive: true,
    });

    const vendorUser = await User.create({
      name: 'Demo Vendor', email: process.env.DEMO_VENDOR_EMAIL || 'vendor@demo.com',
      phone: '+919876543213', password: process.env.DEMO_VENDOR_PASSWORD || 'Demo@123',
      role: 'vendor', isEmailVerified: true, isPhoneVerified: true, isActive: true,
    });

    const builderUser = await User.create({
      name: 'Demo Builder', email: process.env.DEMO_BUILDER_EMAIL || 'builder@demo.com',
      phone: '+919876543214', password: process.env.DEMO_BUILDER_PASSWORD || 'Demo@123',
      role: 'builder', isEmailVerified: true, isPhoneVerified: true, isActive: true,
    });

    // ===== BROKERS / AGENTS (populate the Brokers directory with real records) =====
    const brokerPassword = process.env.DEMO_AGENT_PASSWORD || 'Demo@123';
    await User.create([
      { name: 'Rajesh Kumar', email: 'rajesh.broker@demo.com', phone: '+919812000001', password: brokerPassword, role: 'agent', isEmailVerified: true, isPhoneVerified: true, isActive: true, preferences: { city: 'Hyderabad' } },
      { name: 'Sneha Reddy', email: 'sneha.broker@demo.com', phone: '+919812000002', password: brokerPassword, role: 'agent', isEmailVerified: true, isPhoneVerified: true, isActive: true, preferences: { city: 'Hyderabad' } },
      { name: 'Imran Shaikh', email: 'imran.broker@demo.com', phone: '+919812000003', password: brokerPassword, role: 'agent', isEmailVerified: true, isPhoneVerified: true, isActive: true, preferences: { city: 'Hyderabad' } },
      { name: 'Anita Desai', email: 'anita.broker@demo.com', phone: '+919812000004', password: brokerPassword, role: 'owner', isEmailVerified: true, isPhoneVerified: true, isActive: true, preferences: { city: 'Hyderabad' } },
      { name: 'Vikram Singh', email: 'vikram.broker@demo.com', phone: '+919812000005', password: brokerPassword, role: 'agent', isEmailVerified: true, isPhoneVerified: true, isActive: true, preferences: { city: 'Hyderabad' } },
      { name: 'Lakshmi Nair', email: 'lakshmi.broker@demo.com', phone: '+919812000006', password: brokerPassword, role: 'agent', isEmailVerified: true, isPhoneVerified: true, isActive: true, preferences: { city: 'Hyderabad' } },
    ]);

    console.log('Users seeded');

    // ===== PROPERTIES =====
    const properties = await Property.create([
      {
        title: 'Luxurious 3 BHK Apartment in Jubilee Hills', description: 'Spacious 3 BHK apartment with premium amenities in the heart of Jubilee Hills. Gated community with 24/7 security, swimming pool, and gym. Close to international schools, hospitals, and IT hubs.',
        propertyType: 'residential', propertySubType: 'apartment', listingType: 'buy', price: 15000000, size: 1800, sizeUnit: 'sqft', bedrooms: 3, bathrooms: 3, balconies: 2, floor: 8, totalFloors: 15,
        facing: 'east', age: '1_to_3', possessionStatus: 'ready_to_move', furnishing: 'semi_furnished',
        parking: { covered: 1, open: 1 }, amenities: ['Gym', 'Swimming Pool', 'Security', 'Power Backup', 'Lift', 'Club House', 'Children Play Area'],
        address: { street: 'Road No. 36', locality: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', pincode: '500033' },
        location: { type: 'Point', coordinates: [78.4083, 17.4325] },
        localityInfo: { avgPricePerSqFt: 8500, priceRangeMin: 10000000, priceRangeMax: 25000000, trendDirection: 'up', rating: 4.5 },
        owner: agent._id, status: 'active', isVerified: true, listingTier: 'featured',
        aiScore: { overall: 8.5, rentalYield: 7, capitalAppreciation: 9, proximityScore: 9, infrastructureScore: 8, demandSupplyScore: 8, details: 'Excellent investment in prime Hyderabad locality with strong growth potential.', lastCalculated: new Date() },
        growthPrediction: { oneYear: { percentage: 12, confidence: 0.85 }, threeYear: { percentage: 35, confidence: 0.75 }, fiveYear: { percentage: 60, confidence: 0.65 }, drivers: ['Metro expansion', 'IT corridor growth', 'New international school'], lastCalculated: new Date() },
        priceHistory: [{ price: 14000000, date: new Date('2025-06-01') }, { price: 14500000, date: new Date('2025-12-01') }, { price: 15000000, date: new Date() }],
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), views: 342, uniqueVisitors: 210, inquiries: 28, saves: 45,
      },
      {
        title: 'Modern 2 BHK Flat in Gachibowli for Rent', description: 'Well-maintained 2 BHK flat in a gated community near major IT companies. Fully furnished with modular kitchen, AC, and WiFi-ready. Walking distance to Financial District metro station.',
        propertyType: 'residential', propertySubType: 'apartment', listingType: 'rent', price: 35000, size: 1200, sizeUnit: 'sqft', bedrooms: 2, bathrooms: 2, balconies: 1, floor: 5, totalFloors: 12,
        facing: 'north', age: 'less_than_1', possessionStatus: 'ready_to_move', furnishing: 'furnished',
        parking: { covered: 1, open: 0 }, amenities: ['Gym', 'Security', 'Power Backup', 'Lift', 'Jogging Track'],
        address: { street: 'Nanakramguda Road', locality: 'Gachibowli', city: 'Hyderabad', state: 'Telangana', pincode: '500032' },
        location: { type: 'Point', coordinates: [78.3497, 17.4401] },
        owner: agent._id, status: 'active', isVerified: true, listingTier: 'paid',
        aiScore: { overall: 7.8, rentalYield: 9, capitalAppreciation: 7, proximityScore: 9, infrastructureScore: 8, demandSupplyScore: 7, details: 'High rental demand area near IT corridor.', lastCalculated: new Date() },
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), views: 567, inquiries: 45,
      },
      {
        title: 'Premium Villa in Banjara Hills', description: '4 BHK independent villa with private garden and swimming pool. Italian marble flooring, smart home automation, and designer interiors. In an exclusive gated enclave.',
        propertyType: 'residential', propertySubType: 'villa', listingType: 'buy', price: 45000000, size: 3500, sizeUnit: 'sqft', bedrooms: 4, bathrooms: 5, balconies: 3, totalFloors: 3,
        facing: 'south_east', age: 'less_than_1', possessionStatus: 'ready_to_move', furnishing: 'furnished',
        parking: { covered: 2, open: 2 }, amenities: ['Swimming Pool', 'Garden', 'Security', 'Power Backup', 'Intercom', 'Fire Safety'],
        address: { street: 'Road No. 12', locality: 'Banjara Hills', city: 'Hyderabad', state: 'Telangana', pincode: '500034' },
        location: { type: 'Point', coordinates: [78.4400, 17.4150] },
        owner: agent._id, status: 'active', isVerified: true, listingTier: 'premium',
        aiScore: { overall: 9.2, rentalYield: 6, capitalAppreciation: 9.5, proximityScore: 9, infrastructureScore: 9, demandSupplyScore: 8, details: 'Ultra-premium locality with consistent double-digit appreciation.', lastCalculated: new Date() },
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), views: 890, inquiries: 12,
      },
      {
        title: 'Commercial Office Space in HITEC City', description: 'Grade A commercial office space with plug-and-play setup. Ideal for IT companies and startups. 24/7 access, high-speed internet, and ample parking.',
        propertyType: 'commercial', propertySubType: 'office', listingType: 'rent', price: 120000, size: 3000, sizeUnit: 'sqft', totalFloors: 20, floor: 14,
        facing: 'west', age: 'less_than_1', possessionStatus: 'ready_to_move', furnishing: 'furnished',
        parking: { covered: 5, open: 3 }, amenities: ['Lift', 'Security', 'Power Backup', 'Fire Safety', 'Parking'],
        address: { locality: 'HITEC City', city: 'Hyderabad', state: 'Telangana', pincode: '500081' },
        location: { type: 'Point', coordinates: [78.3772, 17.4486] },
        owner: agent._id, status: 'active', isVerified: false, listingTier: 'paid',
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), views: 230, inquiries: 18,
      },
      {
        title: 'Residential Plot in Shamshabad', description: '200 sq yards HMDA approved plot near Rajiv Gandhi International Airport. Clear title, ready for construction. All utilities available.',
        propertyType: 'land', propertySubType: 'residential_plot', listingType: 'buy', price: 6000000, size: 1800, sizeUnit: 'sqft',
        possessionStatus: 'ready_to_move',
        address: { locality: 'Shamshabad', city: 'Hyderabad', state: 'Telangana', pincode: '501218' },
        location: { type: 'Point', coordinates: [78.4264, 17.2403] },
        owner: agent._id, status: 'active', isVerified: true,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), views: 150, inquiries: 8,
      },
      {
        title: '3 BHK Apartment in Kokapet', description: 'Modern apartment in a premium township with world-class amenities. Close to the Financial District, Outer Ring Road, and major tech parks.',
        propertyType: 'residential', propertySubType: 'apartment', listingType: 'buy', price: 12000000, size: 1650, sizeUnit: 'sqft', bedrooms: 3, bathrooms: 2, balconies: 2, floor: 12, totalFloors: 25,
        facing: 'north_east', age: '1_to_3', possessionStatus: 'ready_to_move', furnishing: 'semi_furnished',
        amenities: ['Gym', 'Swimming Pool', 'Security', 'Club House', 'Jogging Track'],
        address: { locality: 'Kokapet', city: 'Hyderabad', state: 'Telangana', pincode: '500075' },
        location: { type: 'Point', coordinates: [78.3290, 17.4180] },
        owner: agent._id, status: 'active', isVerified: true,
        aiScore: { overall: 8.0, rentalYield: 8, capitalAppreciation: 8, proximityScore: 8, infrastructureScore: 8, demandSupplyScore: 7, details: 'Strong IT corridor with high rental demand.', lastCalculated: new Date() },
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), views: 445, inquiries: 33,
      },
    ]);
    console.log(`${properties.length} properties seeded`);

    // ===== BUILDER =====
    const builder = await Builder.create({
      user: builderUser._id, companyName: 'Prestige Constructions', slug: 'prestige-constructions',
      description: 'One of Hyderabad\'s leading real estate developers with over 25 years of experience delivering premium residential, commercial, and hospitality projects across Hyderabad.',
      foundingYear: 2000, headquarters: 'Hyderabad', operationalCities: ['Hyderabad'],
      reraNumbers: [{ state: 'Telangana', number: 'P02400003388' }],
      totalProjectsCompleted: 85, totalUnitsDelivered: 12000,
      completedProjects: [
        { name: 'Prestige High Fields', location: 'Gachibowli, Hyderabad', totalUnits: 3000, handoverYear: 2022 },
        { name: 'Prestige Falcon City', location: 'Kokapet, Hyderabad', totalUnits: 2500, handoverYear: 2023 },
      ],
      contactEmail: 'info@prestigeconstructions.com', contactPhone: '+914023456789', website: 'https://prestigeconstructions.com',
      rating: 4.3, totalReviews: 156, isVerified: true, status: 'active', subscriptionTier: 'gold',
    });
    console.log('Builder seeded');

    // ===== PROJECT =====
    await Project.insertMany([
      {
        name: 'Prestige Skyline Towers', slug: 'prestige-skyline-towers', description: 'Ultra-luxury high-rise residential project with panoramic city views. Features 2, 3, and 4 BHK configurations with premium specifications.',
        builder: builder._id, propertyType: 'residential', status: 'under_construction',
        priceRange: { min: 9500000, max: 28000000 }, pricePerSqFt: { min: 7500, max: 9000 },
        totalUnits: 450, availableUnits: 180, soldUnits: 270,
        configurations: [
          { type: '2 BHK', size: { min: 1100, max: 1300 }, price: { min: 9500000, max: 11700000 } },
          { type: '3 BHK', size: { min: 1600, max: 1900 }, price: { min: 14000000, max: 17100000 } },
          { type: '4 BHK', size: { min: 2400, max: 3100 }, price: { min: 21000000, max: 28000000 } },
        ],
        address: { locality: 'Financial District', city: 'Hyderabad', state: 'Telangana', pincode: '500032' },
        location: { type: 'Point', coordinates: [78.3548, 17.4225] },
        amenities: ['Infinity Pool', 'Sky Lounge', 'Gym', 'Tennis Court', 'Mini Theatre', 'Co-working Space', 'EV Charging'],
        reraNumber: 'P02400003388', possessionDate: new Date('2027-12-01'), launchDate: new Date('2025-03-01'),
        timeline: [
          { milestone: 'Foundation Complete', expectedDate: new Date('2025-09-01'), status: 'completed' },
          { milestone: 'Structure Complete', expectedDate: new Date('2026-06-01'), status: 'in_progress' },
          { milestone: 'Possession', expectedDate: new Date('2027-12-01'), status: 'pending' },
        ],
        bankPartners: [
          { bankName: 'SBI', interestRate: 8.25, maxLoanPercentage: 80 },
          { bankName: 'HDFC', interestRate: 8.5, maxLoanPercentage: 85 },
          { bankName: 'ICICI', interestRate: 8.75, maxLoanPercentage: 80 },
        ],
        approvalStatus: 'approved', isFeatured: true, views: 1200, inquiries: 85,
      },
    ]);
    console.log('Projects seeded');

    // ===== VENDORS =====
    await Vendor.insertMany([
      {
        user: vendorUser._id, companyName: 'DesignCraft Interiors', slug: 'designcraft-interiors',
        category: 'interiors', description: 'Award-winning interior design studio specializing in luxury residential and commercial spaces. 15+ years of transforming spaces across Hyderabad.',
        yearsInOperation: 15, teamSize: 25, cities: ['Hyderabad'],
        address: { city: 'Hyderabad', state: 'Telangana', pincode: '500034' },
        contactEmail: 'info@designcraft.com', contactPhone: '+919876500001', whatsappNumber: '+919876500001',
        pricing: { type: 'per_project', startingPrice: 250000 },
        rating: 4.6, totalReviews: 78, isVerified: true, status: 'active', subscriptionTier: 'premium',
        portfolio: [{ title: 'Modern Villa Interior', description: 'Complete interior design for 4000 sqft villa in Jubilee Hills', clientName: 'Raj Kumar', testimonial: 'Exceptional work! Transformed our villa completely.' }],
      },
      {
        user: vendorUser._id, companyName: 'VastuShilpa Consultants', slug: 'vastushilpa-consultants',
        category: 'home_vastu', description: 'Certified Vastu consultants providing scientific vastu analysis for residential and commercial properties.',
        yearsInOperation: 20, teamSize: 8, cities: ['Hyderabad'],
        address: { city: 'Hyderabad', state: 'Telangana' },
        contactPhone: '+919876500002', pricing: { type: 'per_project', startingPrice: 15000 },
        rating: 4.8, totalReviews: 120, isVerified: true, status: 'active',
      },
      {
        user: vendorUser._id, companyName: 'Royal Furniture Works', slug: 'royal-furniture-works',
        category: 'furniture', description: 'Custom furniture manufacturer offering premium quality wooden and modern furniture for homes and offices.',
        yearsInOperation: 12, teamSize: 30, cities: ['Hyderabad'],
        address: { city: 'Hyderabad', state: 'Telangana' },
        contactPhone: '+919876500003', pricing: { type: 'per_project', startingPrice: 100000 },
        rating: 4.4, totalReviews: 65, isVerified: true, status: 'active',
      },
    ]);
    console.log('Vendors seeded');

    // ===== MAGAZINE ARTICLES =====
    await Magazine.create([
      {
        title: 'Hyderabad Real Estate Market Report Q1 2026', excerpt: 'Comprehensive analysis of Hyderabad property market trends, price movements, and investment hotspots for Q1 2026.',
        content: 'The Hyderabad real estate market continues to show strong growth in Q1 2026. Residential property prices have appreciated by 8-12% year-on-year across major micro-markets. The Financial District and Kokapet corridors have emerged as the fastest-growing areas, driven by metro connectivity and IT sector expansion.\n\nKey Highlights:\n- Average price per sq ft in Hyderabad crossed ₹7,500 for premium apartments\n- Gachibowli and HITEC City continue to lead in rental demand\n- New project launches increased by 25% compared to Q1 2025\n- Foreign institutional investment in Hyderabad real estate grew by 40%\n\nThe market outlook remains positive with multiple infrastructure projects underway including the Regional Ring Road and metro extensions.',
        coverImage: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800', category: 'market_reports',
        tags: ['hyderabad', 'market-report', 'Q1-2026', 'investment'],
        author: { name: 'Priya Sharma', bio: 'Senior Real Estate Analyst' },
        seoTitle: 'Hyderabad Real Estate Market Report Q1 2026', seoDescription: 'Detailed analysis of Hyderabad property market trends and investment opportunities.',
        status: 'published', publishedAt: new Date(), isFeatured: true, views: 2340, readTime: 8, createdBy: admin._id,
      },
      {
        title: 'First-Time Home Buyer\'s Complete Guide for Hyderabad', excerpt: 'Everything you need to know about buying your first property in Hyderabad - from budget planning to registration.',
        content: 'Buying your first home is one of the most significant financial decisions you will make. This comprehensive guide walks you through every step of the process in Hyderabad.\n\n1. Budget Assessment\n2. Home Loan Pre-approval\n3. Property Search\n4. Legal Due Diligence\n5. TS-RERA Verification\n6. Price Negotiation\n7. Sale Agreement\n8. Registration & Stamp Duty\n9. Possession & Handover\n10. Post-Purchase Steps',
        coverImage: 'https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?w=800', category: 'buyer_guides',
        tags: ['first-time-buyer', 'guide', 'home-buying', 'hyderabad'],
        author: { name: 'Vikram Mehta', bio: 'Real Estate Expert' },
        status: 'published', publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), views: 5670, readTime: 15, createdBy: admin._id,
      },
      {
        title: 'Top 5 Investment Hotspots in Hyderabad for 2026', excerpt: 'Emerging Hyderabad micro-markets that promise the highest returns on investment in the coming years.',
        content: 'Based on infrastructure development, IT sector growth, and government initiatives, these 5 Hyderabad micro-markets offer the best real estate investment potential for 2026:\n\n1. Kokapet - Financial District expansion\n2. Tellapur - Outer Ring Road growth corridor\n3. Kollur - Affordable housing and metro influence\n4. Narsingi - Seamless Financial District connectivity\n5. Bachupally - IT and pharma employment hub',
        coverImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800', category: 'investment_tips',
        tags: ['investment', 'hotspots', '2026', 'hyderabad'],
        author: { name: 'Anand Reddy', bio: 'Investment Analyst' },
        status: 'published', publishedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), isTrending: true, views: 8920, readTime: 10, createdBy: admin._id,
      },
    ]);
    console.log('Magazine articles seeded');

    // ===== AUCTIONS =====
    await Auction.insertMany([
      {
        title: '3 BHK Flat in Madhapur - Bank Auction', slug: '3-bhk-flat-madhapur-bank-auction',
        description: 'Bank-seized 3 BHK residential apartment in a reputed gated community. Well-maintained property with all amenities.',
        propertyType: 'residential', propertySubType: 'Apartment', auctionType: 'bank', bankName: 'State Bank of India',
        address: { locality: 'Madhapur', city: 'Hyderabad', state: 'Telangana', pincode: '500081' },
        location: { type: 'Point', coordinates: [78.3880, 17.4480] },
        size: 1650, sizeUnit: 'sqft', floor: 6, totalFloors: 14, structuralCondition: 'good',
        legalDocuments: [
          { title: 'Possession Order', type: 'possession_order', url: '/documents/possession-order.pdf' },
          { title: 'Sale Notice', type: 'sale_notice', url: '/documents/sale-notice.pdf' },
        ],
        reservePrice: 8500000, emdAmount: 850000, minimumBidIncrement: 100000,
        inspectionDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), inspectionTime: '10:00 AM - 2:00 PM',
        auctionDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), auctionTime: '11:00 AM',
        emdDeadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
        contactPerson: { name: 'SBI Recovery Cell', phone: '+914023451234', email: 'recovery@sbi.co.in', designation: 'Chief Manager' },
        status: 'upcoming', views: 340, inquiries: 15, createdBy: admin._id,
      },
      {
        title: 'Commercial Property in Begumpet - DRT Auction', slug: 'commercial-property-begumpet-drt-auction',
        description: 'Prime commercial property on main road. Suitable for office or showroom. DRT ordered sale.',
        propertyType: 'commercial', auctionType: 'drt',
        drtDetails: { tribunalName: 'DRT Hyderabad', caseNumber: 'DRT/HYD/2025/1234' },
        address: { locality: 'Begumpet', city: 'Hyderabad', state: 'Telangana', pincode: '500016' },
        location: { type: 'Point', coordinates: [78.4676, 17.4432] },
        size: 2500, sizeUnit: 'sqft', structuralCondition: 'fair',
        reservePrice: 15000000, emdAmount: 1500000, minimumBidIncrement: 200000,
        auctionDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), auctionTime: '3:00 PM',
        emdDeadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
        contactPerson: { name: 'DRT Recovery Officer', phone: '+914024567890', designation: 'Recovery Officer' },
        status: 'upcoming', views: 200, inquiries: 8, createdBy: admin._id,
      },
    ]);
    console.log('Auctions seeded');

    // ===== SUBSCRIPTIONS =====
    await Subscription.create({
      user: agent._id, userType: 'agent', plan: 'gold',
      features: { maxListings: 50, featuredListings: 5, monthlyLeads: 150, prioritySupport: true, analyticsAccess: true, verifiedBadge: true },
      price: 2499, billingCycle: 'monthly',
      startDate: new Date(), endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: 'active',
      invoices: [{ invoiceNumber: 'INV-001', amount: 2499, paidAt: new Date(), paymentMethod: 'razorpay', transactionId: 'pay_demo_001', status: 'paid' }],
    });
    console.log('Subscriptions seeded');

    console.log('\n✅ Seed completed successfully!');
    console.log('\n📋 Demo Login Credentials:');
    console.log(`   Buyer:   ${process.env.DEMO_BUYER_EMAIL || 'buyer@demo.com'} / ${process.env.DEMO_BUYER_PASSWORD || 'Demo@123'}`);
    console.log(`   Agent:   ${process.env.DEMO_AGENT_EMAIL || 'agent@demo.com'} / ${process.env.DEMO_AGENT_PASSWORD || 'Demo@123'}`);
    console.log(`   Admin:   ${process.env.DEMO_ADMIN_EMAIL || 'admin@demo.com'} / ${process.env.DEMO_ADMIN_PASSWORD || 'Admin@123'}`);
    console.log(`   Vendor:  ${process.env.DEMO_VENDOR_EMAIL || 'vendor@demo.com'} / ${process.env.DEMO_VENDOR_PASSWORD || 'Demo@123'}`);
    console.log(`   Builder: ${process.env.DEMO_BUILDER_EMAIL || 'builder@demo.com'} / ${process.env.DEMO_BUILDER_PASSWORD || 'Demo@123'}`);

    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seed();

import { TestMongoContainer } from '../helpers/mongoContainer';
import { Lead } from '../../src/modules/lead/lead.model';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Lead Model with Real MongoDB Container', () => {
  let buyerId: mongoose.Types.ObjectId;
  let agentId: mongoose.Types.ObjectId;
  let propertyId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const buyer = await User.create({
      name: 'Interested Buyer',
      email: 'buyer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerId = buyer._id;

    const agent = await User.create({
      name: 'Real Estate Agent',
      email: 'agent@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentId = agent._id;

    const property = await Property.create({
      title: 'Lead Test Property',
      slug: 'lead-test-property',
      description: 'Property description for lead inquiries.',
      price: 12000000,
      listingType: 'sale',
      propertyType: 'apartment',
      address: { locality: 'Kondapur', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 1600 },
      media: [{ url: 'https://images.example.com/prop.jpg', order: 0 }],
      owner: agentId,
    });
    propertyId = property._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create lead inquiry and advance through pipeline status', async () => {
    const lead = await Lead.create({
      property: propertyId,
      buyer: buyerId,
      name: 'Interested Buyer',
      email: 'buyer@example.com',
      phone: '+919876543210',
      message: 'I want to schedule a visit this Saturday morning.',
      status: 'new',
      city: 'Hyderabad',
      locality: 'Kondapur',
    });

    expect(lead._id).toBeDefined();
    expect(lead.status).toBe('new');

    // Update status to qualified and assign to agent
    lead.status = 'qualified';
    lead.assignedTo = agentId;
    lead.notes = 'Client pre-approved for 1.2Cr loan with HDFC.';
    await lead.save();

    const savedLead = await Lead.findById(lead._id)
      .populate('assignedTo', 'name email role')
      .populate('buyer', 'name email');

    expect(savedLead?.status).toBe('qualified');
    expect((savedLead?.assignedTo as any).name).toBe('Real Estate Agent');
    expect((savedLead?.buyer as any).email).toBe('buyer@example.com');
  });

  it('should support marketplace lead monetization attributes', async () => {
    const marketplaceLead = await Lead.create({
      name: 'High Value Investor',
      email: 'investor@example.com',
      phone: '+919123456789',
      message: 'Looking for commercial floor plates in Financial District.',
      status: 'new',
      isMarketplaceEligible: true,
      price: 1500,
      city: 'Hyderabad',
    });

    expect(marketplaceLead.isMarketplaceEligible).toBe(true);
    expect(marketplaceLead.price).toBe(1500);
    expect(marketplaceLead.isPurchased).toBe(false);

    // Simulate lead purchase by agent
    marketplaceLead.isPurchased = true;
    marketplaceLead.purchasedBy = agentId;
    await marketplaceLead.save();

    const purchased = await Lead.findById(marketplaceLead._id);
    expect(purchased?.isPurchased).toBe(true);
    expect(purchased?.purchasedBy?.toString()).toBe(agentId.toString());
  });
});

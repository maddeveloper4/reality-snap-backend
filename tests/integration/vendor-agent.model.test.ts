import { TestMongoContainer } from '../helpers/mongoContainer';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Vendor & Agent Models with Real MongoDB Container', () => {
  let agentUserId: mongoose.Types.ObjectId;
  let buyerUserId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const agentUser = await User.create({
      name: 'Top Agent User',
      email: 'agent.user@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentUserId = agentUser._id;

    const buyerUser = await User.create({
      name: 'Booking Client',
      email: 'client@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerUserId = buyerUser._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create and update Vendor profile with consultation booking slots', async () => {
    const vendor = await Vendor.create({
      name: 'Studio Design Architects',
      slug: 'studio-design-architects',
      category: 'interior_design',
      phone: '+919988776655',
      email: 'info@studiodesign.com',
      city: 'Hyderabad',
      rating: 4.9,
      reviewCount: 28,
      isVerified: true,
      bookingSlots: [
        {
          date: '2026-09-01',
          timeSlot: '10:00 AM - 11:00 AM',
          status: 'available',
        },
      ],
    });

    expect(vendor._id).toBeDefined();
    expect(vendor.category).toBe('interior_design');
    expect(vendor.bookingSlots?.length).toBe(1);

    // Book the slot
    vendor.bookingSlots![0].status = 'booked';
    vendor.bookingSlots![0].bookedBy = buyerUserId;
    vendor.bookingSlots![0].clientName = 'Booking Client';
    vendor.bookingSlots![0].clientEmail = 'client@example.com';
    await vendor.save();

    const updated = await Vendor.findById(vendor._id);
    expect(updated?.bookingSlots?.[0].status).toBe('booked');
    expect(updated?.bookingSlots?.[0].bookedBy?.toString()).toBe(buyerUserId.toString());
  });

  it('should create Agent profile with nested team members', async () => {
    const agent = await Agent.create({
      user: agentUserId,
      licenseNumber: 'TS-RERA-AGT-9988',
      experienceYears: 8,
      agencyName: 'Apex Real Estate Partners',
      isAgencyLead: true,
      city: 'Hyderabad',
      operatingLocalities: ['Gachibowli', 'Madhapur', 'Jubilee Hills'],
      teamMembers: [
        {
          name: 'Junior Associate 1',
          role: 'junior_agent',
          dealsClosed: 5,
          joinedAt: new Date(),
        },
      ],
    });

    expect(agent._id).toBeDefined();
    expect(agent.operatingLocalities.length).toBe(3);
    expect(agent.teamMembers.length).toBe(1);
    expect(agent.teamMembers[0].name).toBe('Junior Associate 1');
  });
});

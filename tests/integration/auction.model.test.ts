import { TestMongoContainer } from '../helpers/mongoContainer';
import { Auction } from '../../src/modules/auction/auction.model';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Auction Model with Real MongoDB Container', () => {
  let ownerId: mongoose.Types.ObjectId;
  let bidderId: mongoose.Types.ObjectId;
  let propertyId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const owner = await User.create({
      name: 'Auction Host Owner',
      email: 'host@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    ownerId = owner._id;

    const bidder = await User.create({
      name: 'Top Bidder',
      email: 'bidder@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    bidderId = bidder._id;

    const property = await Property.create({
      title: 'Auction Property in Banjara Hills',
      slug: 'auction-property-banjara-hills',
      description: 'Bank auction residential plot.',
      price: 25000000,
      listingType: 'sale',
      propertyType: 'plot',
      address: { locality: 'Banjara Hills', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 3500 },
      media: [{ url: 'https://images.example.com/plot.jpg', order: 0 }],
      owner: ownerId,
    });
    propertyId = property._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create an auction with document attachments and starting bid', async () => {
    const startTime = new Date();
    const endTime = new Date(Date.now() + 86400000);

    const auction = await Auction.create({
      property: propertyId,
      title: 'Prime Banjara Hills E-Auction',
      startingBid: 20000000,
      reservePrice: 24000000,
      minBidIncrement: 100000,
      status: 'active',
      startTime,
      endTime,
      documents: [
        {
          name: 'Title Deed & Verification Report',
          url: 'https://storage.example.com/docs/title.pdf',
          category: 'title_report',
        },
        {
          name: 'EMD Terms & Escrow Instruction',
          url: 'https://storage.example.com/docs/emd.pdf',
          category: 'emd_details',
        },
      ],
    });

    expect(auction._id).toBeDefined();
    expect(auction.startingBid).toBe(20000000);
    expect(auction.status).toBe('active');
    expect(auction.documents?.length).toBe(2);
    expect(auction.documents?.[0].category).toBe('title_report');
  });

  it('should update highest bid and bidder reference', async () => {
    const auction = await Auction.create({
      property: propertyId,
      title: 'Bidding Test Auction',
      startingBid: 10000000,
      minBidIncrement: 50000,
      status: 'active',
      startTime: new Date(),
      endTime: new Date(Date.now() + 86400000),
    });

    auction.currentHighestBid = 10500000;
    auction.highestBidder = bidderId;
    await auction.save();

    const updated = await Auction.findById(auction._id).populate('highestBidder', 'name email');
    expect(updated?.currentHighestBid).toBe(10500000);
    expect((updated?.highestBidder as any).email).toBe('bidder@example.com');
  });
});

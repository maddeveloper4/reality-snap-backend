import { Auction } from './auction.model';
import { AuctionRegistration } from './auction-registration.model';
import { Property } from '../property/property.model';
import { User } from '../user/user.model';
import { Transaction } from '../payment/transaction.model';
import {
  CreateAuctionInput,
  UpdateAuctionInput,
  PlaceBidInput,
  AuctionQueryInput,
  AddAuctionDocumentInput,
  TopBanksQueryInput,
} from './auction.validator';
import {
  AppError,
  sendEmail,
  getAuctionOutbidEmail,
  getAuctionRegistrationApprovedEmail,
  getAuctionWinnerSettlementEmail,
  getAuctionOwnerConcludedEmail,
  buildPdf14Document,
  parsePaginationParams,
  buildPaginationMeta,
  buildDeterministicSort,
  createSafeSearchRegExp,
} from '../../utils';
import { NotificationService } from '../notification/notification.service';
import { Types } from 'mongoose';
import { emitAuctionBid } from '../../socket';

export interface TopBankItem {
  bankName: string;
  propertyCount: number;
  logoUrl?: string;
  domain?: string;
}

const KNOWN_BANK_METADATA: Record<string, { logoUrl?: string; domain?: string }> = {
  'state bank of india': { domain: 'onlinesbi.sbi', logoUrl: '/images/banks/sbi-logo.png' },
  'sbi': { domain: 'onlinesbi.sbi', logoUrl: '/images/banks/sbi-logo.png' },
  'bank of baroda': { domain: 'bankofbaroda.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=bankofbaroda.in' },
  'canara bank': { domain: 'canarabank.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=canarabank.com' },
  'axis bank': { domain: 'axisbank.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=axisbank.com' },
  'icici bank': { domain: 'icicibank.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=icicibank.com' },
  'hdfc bank': { domain: 'hdfcbank.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=hdfcbank.com' },
  'punjab national bank': { domain: 'pnbindia.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=pnbindia.in' },
  'pnb': { domain: 'pnbindia.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=pnbindia.in' },
  'kotak mahindra bank': { domain: 'kotak.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=kotak.com' },
  'kotak bank': { domain: 'kotak.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=kotak.com' },
  'union bank of india': { domain: 'unionbankofindia.co.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=unionbankofindia.co.in' },
  'bank of india': { domain: 'bankofindia.co.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=bankofindia.co.in' },
  'indian bank': { domain: 'indianbank.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=indianbank.in' },
  'central bank of india': { domain: 'centralbankofindia.co.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=centralbankofindia.co.in' },
  'idbi bank': { domain: 'idbibank.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=idbibank.in' },
  'yes bank': { domain: 'yesbank.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=yesbank.in' },
  'federal bank': { domain: 'federalbank.co.in', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=federalbank.co.in' },
  'indusind bank': { domain: 'indusind.com', logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=indusind.com' },
};


export class AuctionService {
  static async createAuction(userId: string, userRole: string, input: CreateAuctionInput) {
    const property = await Property.findById(input.property);
    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only create auctions for your own properties', 403);
    }

    if (property.status === 'sold' || property.status === 'rented') {
      throw new AppError(`Cannot create an auction for a property that is already marked as ${property.status}`, 400);
    }

    // Check for existing active or upcoming auctions on the same property
    const existingActive = await Auction.findOne({
      property: property._id,
      status: { $in: ['active', 'upcoming'] },
    });

    if (existingActive) {
      throw new AppError('An active or upcoming auction already exists for this property', 400);
    }

    if (input.endTime <= input.startTime) {
      throw new AppError('Auction end time must be after start time', 400);
    }

    const now = new Date();
    const derivedStatus = input.startTime <= now && input.endTime >= now ? 'active' : 'upcoming';

    const auction = await Auction.create({
      ...input,
      auctionId: input.auctionId?.trim() || undefined,
      bankDetails: input.bankDetails,
      emdAmount: input.emdAmount,
      property: new Types.ObjectId(input.property),
      currentHighestBid: input.startingBid,
      status: (input as any).status || derivedStatus,
    });

    // Automatically transition property status to in-auction
    property.status = 'in-auction';
    await property.save();

    return auction;
  }


  static async registerForAuction(auctionId: string, userId: string, depositTransactionId?: string) {
    if (!Types.ObjectId.isValid(auctionId)) {
      throw new AppError('Invalid auction ID format', 400);
    }
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      throw new AppError('Auction listing not found', 404);
    }

    const existing = await AuctionRegistration.findOne({ auction: auctionId, user: userId });
    if (existing) {
      throw new AppError('You are already registered for this auction', 409);
    }

    let depositPaid = false;
    let status: 'pending' | 'approved' = 'pending';

    if (depositTransactionId) {
      if (!Types.ObjectId.isValid(depositTransactionId)) {
        throw new AppError('Invalid deposit transaction ID format', 400);
      }

      const transaction = await Transaction.findOne({
        _id: new Types.ObjectId(depositTransactionId),
        user: new Types.ObjectId(userId),
        status: 'success',
      });

      if (!transaction) {
        throw new AppError('Valid and successful deposit transaction record is required for auto-approval', 400);
      }

      depositPaid = true;
      status = 'approved';
    }

    const registration = await AuctionRegistration.create({
      auction: new Types.ObjectId(auctionId),
      user: new Types.ObjectId(userId),
      depositPaid,
      depositTransactionId,
      status,
    });

    if (status === 'approved') {
      User.findById(userId).then((user) => {
        if (user && user.email) {
          const emailData = getAuctionRegistrationApprovedEmail({
            bidderName: user.name,
            auctionTitle: auction.title,
            auctionId: auction._id.toString(),
            startingBid: auction.startingBid,
            startTime: auction.startTime,
          });


          sendEmail({
            to: user.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return registration;
  }



  static async placeBid(auctionId: string, userId: string, input: PlaceBidInput) {
    if (!Types.ObjectId.isValid(auctionId)) {
      throw new AppError('Invalid auction ID format', 400);
    }
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      throw new AppError('Auction listing not found', 404);
    }

    const now = new Date();
    if (now < auction.startTime || now > auction.endTime || auction.status !== 'active') {
      throw new AppError('Bidding is only allowed while the auction is active', 400);
    }

    // Check registration approval
    const reg = await AuctionRegistration.findOne({
      auction: auctionId,
      user: userId,
      status: 'approved',
    });

    if (!reg) {
      throw new AppError('You must have an approved registration to place bids on this auction', 403);
    }

    const minRequiredBid = auction.currentHighestBid + auction.minBidIncrement;
    if (input.bidAmount < minRequiredBid) {
      throw new AppError(
        `Bid amount must be at least ₹${minRequiredBid} (current highest ₹${auction.currentHighestBid} + min increment ₹${auction.minBidIncrement})`,
        400
      );
    }

    const updatedAuction = await Auction.findOneAndUpdate(
      {
        _id: auctionId,
        status: 'active',
        currentHighestBid: { $lte: input.bidAmount - auction.minBidIncrement },
      },
      {
        $set: {
          currentHighestBid: input.bidAmount,
          highestBidder: new Types.ObjectId(userId),
        },
      },
      { new: true }
    );

    if (!updatedAuction) {
      throw new AppError('Bid submission failed: A higher or concurrent bid was placed. Please refresh and try again.', 409);
    }

    // Broadcast new bid via Socket.IO
    emitAuctionBid(auctionId, {
      auctionId: updatedAuction._id.toString(),
      currentHighestBid: updatedAuction.currentHighestBid,
      highestBidder: userId,
      updatedAt: updatedAuction.updatedAt,
    });

    // Notify previous highest bidder if outbid
    if (auction.highestBidder && auction.highestBidder.toString() !== userId) {
      User.findById(auction.highestBidder).then((prevBidder) => {
        if (prevBidder && prevBidder.email) {
          const emailData = getAuctionOutbidEmail({
            bidderName: prevBidder.name,
            currentHighestBid: input.bidAmount,
            auctionId: auctionId,
          });

          sendEmail({
            to: prevBidder.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }


    return updatedAuction;
  }

  static async getAuctions(query: AuctionQueryInput) {
    const filter: Record<string, any> = {};

    if (query.status && query.status !== 'all') {
      if (query.status === 'upcoming') {
        // Include both upcoming and live/active auctions that have not ended yet
        filter.status = { $in: ['upcoming', 'active'] };
        filter.endTime = { $gte: new Date() };
      } else {
        filter.status = query.status;
      }
    }

    if (query.auctionId) {
      filter.auctionId = { $regex: query.auctionId.trim(), $options: 'i' };
    }

    if (query.property) {
      filter.property = new Types.ObjectId(query.property);
    }

    const searchTerm = (query.search || (query as any).q)?.trim();
    if (searchTerm) {
      const safeRegex = createSafeSearchRegExp(searchTerm);
      const matchingProps = await Property.find({
        $or: [
          { title: safeRegex },
          { 'address.city': safeRegex },
          { 'address.locality': safeRegex },
        ],
      }).select('_id');
      const propIds = matchingProps.map((p) => p._id);

      const searchConditions: any[] = [
        { title: safeRegex },
        { auctionId: safeRegex },
        { 'bankDetails.bankName': safeRegex },
      ];
      if (propIds.length > 0) {
        searchConditions.push({ property: { $in: propIds } });
      }

      filter.$or = searchConditions;
    }

    const aType = (query as any).auctionType || (query as any).type;
    if (aType && aType !== 'all') {
      const typeRegex = createSafeSearchRegExp(aType);
      const typeCond = {
        $or: [
          { 'bankDetails.auctionType': typeRegex },
          { title: typeRegex },
          { 'bankDetails.bankName': typeRegex },
        ],
      };
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, typeCond];
        delete filter.$or;
      } else {
        filter.$and = [typeCond];
      }
    }

    if ((query as any).bank) {
      filter['bankDetails.bankName'] = createSafeSearchRegExp((query as any).bank);
    }

    if ((query as any).minPrice !== undefined || (query as any).maxPrice !== undefined) {
      const priceFilter: Record<string, any> = {};
      if ((query as any).minPrice !== undefined) priceFilter.$gte = Number((query as any).minPrice);
      if ((query as any).maxPrice !== undefined) priceFilter.$lte = Number((query as any).maxPrice);
      filter.startingBid = priceFilter;
    }

    const page = Number(query.page) || 1;
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
    const skip = (page - 1) * limit;

    let sortOption: Record<string, any> = { startTime: 1 };
    if ((query as any).sort === 'newest') sortOption = { createdAt: -1 };
    else if ((query as any).sort === 'ending_soon') sortOption = { endTime: 1 };
    else if ((query as any).sort === 'price_asc') sortOption = { startingBid: 1 };
    else if ((query as any).sort === 'price_desc') sortOption = { startingBid: -1 };

    const deterministicSort = buildDeterministicSort(sortOption);

    const [auctions, total] = await Promise.all([
      Auction.find(filter)
        .populate('property', 'title price address media')
        .populate('highestBidder', 'name avatar')
        .sort(deterministicSort)
        .skip(skip)
        .limit(limit),
      Auction.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      auctions,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  static async getAuctionById(id: string) {
    const isObjectId = Types.ObjectId.isValid(id);
    const auction = isObjectId
      ? await Auction.findById(id)
          .populate('property')
          .populate('highestBidder', 'name avatar')
      : await Auction.findOne({ auctionId: id.trim() })
          .populate('property')
          .populate('highestBidder', 'name avatar');

    if (!auction) {
      throw new AppError('Auction not found', 404);
    }
    return auction;
  }

  static async getMyAuctions(userId: string, queryParams?: Record<string, any>) {
    const { page, limit, skip } = parsePaginationParams(queryParams, 10, 50);
    const sort = buildDeterministicSort({ createdAt: -1 });

    const userProperties = await Property.find({ owner: userId }).select('_id');
    const propertyIds = userProperties.map((p) => p._id);

    if (propertyIds.length === 0) {
      return { auctions: [], meta: buildPaginationMeta(page, limit, 0) };
    }

    const filter = { property: { $in: propertyIds } };

    const [auctions, total] = await Promise.all([
      Auction.find(filter)
        .populate('property', 'title price address media')
        .populate('highestBidder', 'name avatar')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Auction.countDocuments(filter),
    ]);

    return {
      auctions,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  static async updateAuction(
    auctionId: string,
    userId: string,
    userRole: string,
    input: UpdateAuctionInput
  ) {
    const auction = await Auction.findById(auctionId).populate('property');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    const propertyOwner = (auction.property as any)?.owner?.toString();
    if (propertyOwner !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only edit your own auctions', 403);
    }

    if (auction.status === 'completed' || auction.status === 'cancelled') {
      throw new AppError(`Cannot edit an auction that is already ${auction.status}`, 400);
    }

    const startTime = input.startTime ? new Date(input.startTime) : auction.startTime;
    const endTime = input.endTime ? new Date(input.endTime) : auction.endTime;

    if (endTime <= startTime) {
      throw new AppError('Auction end time must be after start time', 400);
    }

    const hasBids =
      (auction.currentHighestBid && auction.currentHighestBid > auction.startingBid) ||
      !!auction.highestBidder;

    if (hasBids) {
      if (input.startingBid !== undefined && input.startingBid !== auction.startingBid) {
        throw new AppError('Cannot modify starting bid after bids have already been placed', 400);
      }
      if (input.reservePrice !== undefined && input.reservePrice < auction.currentHighestBid) {
        throw new AppError('Reserve price cannot be set lower than the current highest bid', 400);
      }
    }

    if (input.auctionId !== undefined) auction.auctionId = input.auctionId.trim();
    if (input.title !== undefined) auction.title = input.title;
    if (input.startingBid !== undefined && !hasBids) auction.startingBid = input.startingBid;
    if (input.reservePrice !== undefined) auction.reservePrice = input.reservePrice;
    if (input.minBidIncrement !== undefined) auction.minBidIncrement = input.minBidIncrement;
    if (input.startTime !== undefined) auction.startTime = startTime;
    if (input.endTime !== undefined) auction.endTime = endTime;
    if (input.terms !== undefined) auction.terms = input.terms;
    if (input.brochureUrl !== undefined) auction.brochureUrl = input.brochureUrl;
    if (input.images !== undefined) auction.images = input.images;
    if (input.documents !== undefined) auction.documents = input.documents;
    if (input.bankDetails !== undefined) auction.bankDetails = input.bankDetails;
    if (input.emdAmount !== undefined) auction.emdAmount = input.emdAmount;
    if (input.status !== undefined) {
      auction.status = input.status;
      if (input.status === 'cancelled') {
        const propertyId = (auction.property as any)?._id || auction.property;
        const otherActive = await Auction.findOne({
          property: propertyId,
          _id: { $ne: auction._id },
          status: { $in: ['active', 'upcoming'] },
        });
        if (!otherActive) {
          await Property.updateOne({ _id: propertyId, status: 'in-auction' }, { $set: { status: 'available' } });
        }
      }
    } else if (auction.status === 'upcoming') {
      const now = new Date();
      if (auction.startTime <= now && auction.endTime >= now) {
        auction.status = 'active';
      }
    }

    await auction.save();
    return auction;
  }

  static async addDocument(
    auctionId: string,
    userId: string,
    userRole: string,
    input: AddAuctionDocumentInput
  ) {
    const auction = await Auction.findById(auctionId).populate('property');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    const propertyOwner = (auction.property as any)?.owner?.toString();
    if (propertyOwner !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only add documents to your own auctions', 403);
    }

    const doc = {
      _id: new Types.ObjectId(),
      name: input.name,
      url: input.url,
      category: input.category || 'other',
      uploadedAt: new Date(),
    };

    if (!auction.documents) {
      auction.documents = [];
    }
    auction.documents.push(doc as any);
    await auction.save();

    return doc;
  }

  static async deleteDocument(
    auctionId: string,
    docId: string,
    userId: string,
    userRole: string
  ) {
    const auction = await Auction.findById(auctionId).populate('property');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    const propertyOwner = (auction.property as any)?.owner?.toString();
    if (propertyOwner !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only delete documents from your own auctions', 403);
    }

    if (!auction.documents || auction.documents.length === 0) {
      throw new AppError('Document attachment not found', 404);
    }

    const docExists = auction.documents.some((d) => d._id?.toString() === docId);
    if (!docExists) {
      throw new AppError('Document attachment not found', 404);
    }

    auction.documents = auction.documents.filter((d) => d._id?.toString() !== docId);
    await auction.save();

    return { message: 'Auction document removed successfully' };
  }

  static async generateBrochure(auctionId: string): Promise<{ buffer: Buffer; filename: string }> {
    const auction = await Auction.findById(auctionId)
      .populate('property')
      .populate('highestBidder', 'name email avatar');

    if (!auction) {
      throw new AppError('Auction listing not found for brochure generation', 404);
    }

    const prop = auction.property as any;
    const propertyTitle = prop?.title || auction.title;
    const cleanTitle = propertyTitle.replace(/[^a-zA-Z0-9 ]/g, '').trim() || 'auction';
    const filename = `${cleanTitle.toLowerCase().replace(/\s+/g, '_')}_auction_brochure.pdf`;

    const owner = prop?.owner ? await User.findById(prop.owner).select('name email phone') : null;
    const ownerName = owner?.name || 'Verified Property Owner';

    const lines: string[] = [
      `============================================================`,
      `REALITY SNAP -- OFFICIAL AUCTION BROCHURE & CATALOGUE`,
      `============================================================`,
      ``,
      `AUCTION: ${auction.title.toUpperCase()}`,
      `AUCTION ID: ${auction._id.toString()}`,
      `STATUS: ${auction.status.toUpperCase()}`,
      `START TIME: ${new Date(auction.startTime).toUTCString()}`,
      `END TIME: ${new Date(auction.endTime).toUTCString()}`,
      ``,
      `------------------------------------------------------------`,
      `BIDDING PARAMETERS`,
      `------------------------------------------------------------`,
      `STARTING BID: INR ${auction.startingBid.toLocaleString('en-IN')}`,
      `MINIMUM BID INCREMENT: INR ${auction.minBidIncrement.toLocaleString('en-IN')}`,
      `RESERVE PRICE: ${auction.reservePrice ? `INR ${auction.reservePrice.toLocaleString('en-IN')}` : 'Undisclosed / None'}`,
      `CURRENT HIGHEST BID: INR ${auction.currentHighestBid.toLocaleString('en-IN')}`,
      ``,
      `------------------------------------------------------------`,
      `PROPERTY DETAILS & SPECIFICATIONS`,
      `------------------------------------------------------------`,
      `PROPERTY NAME: ${prop?.title || 'N/A'}`,
      `TYPE: ${(prop?.propertyType || 'Residential').toUpperCase()} | LISTING: ${(prop?.listingType || 'Sale').toUpperCase()}`,
      `LOCATION: ${prop?.address?.locality || 'N/A'}, ${prop?.address?.city || 'N/A'}, ${prop?.address?.state || 'N/A'} (${prop?.address?.pincode || 'N/A'})`,
      `AREA: ${prop?.features?.areaSqFt || 'N/A'} sq.ft | BEDROOMS: ${prop?.features?.bedrooms ?? 'N/A'} | BATHROOMS: ${prop?.features?.bathrooms ?? 'N/A'}`,
      `FURNISHING: ${(prop?.features?.furnishing || 'Unfurnished').toUpperCase()}`,
      `LISTED BY OWNER: ${ownerName}`,
      ``,
      `------------------------------------------------------------`,
      `AMENITIES & HIGHLIGHTS`,
      `------------------------------------------------------------`,
      prop?.amenities && prop.amenities.length > 0 ? prop.amenities.join(', ') : 'Gated Security, Power Backup, Water Supply, Parking',
      ``,
      `------------------------------------------------------------`,
      `AUCTION TERMS & CONDITIONS`,
      `------------------------------------------------------------`,
      auction.terms || 'Standard Reality Snap auction terms apply. Earnest Money Deposit (EMD) required to unlock live bidding. All bids are final and binding.',
      ``,
      `------------------------------------------------------------`,
      `ATTACHED VERIFIED DOCUMENTS`,
      `------------------------------------------------------------`,
    ];

    if (auction.documents && auction.documents.length > 0) {
      for (const doc of auction.documents) {
        lines.push(`* [${(doc.category || 'other').toUpperCase().replace('_', ' ')}] ${doc.name}`);
      }
    } else {
      lines.push(`* Title Deed, EMD Terms, and Property Notice available upon registration.`);
    }

    lines.push(``);
    lines.push(`------------------------------------------------------------`);
    lines.push(`EMD ESCROW & BIDDING INSTRUCTIONS`);
    lines.push(`------------------------------------------------------------`);
    lines.push(`1. Register for auction and lock mandatory Earnest Money Deposit (EMD).`);
    lines.push(`2. Real-time live bidding updates occur via WebSocket protocol.`);
    lines.push(`3. Winning bidder is declared at auction endTime.`);
    lines.push(`4. Unsuccessful bidders receive full EMD escrow refunds.`);
    lines.push(``);
    lines.push(`------------------------------------------------------------`);
    lines.push(`DISCLAIMER`);
    lines.push(`------------------------------------------------------------`);
    lines.push(`Official digital brochure issued by Reality Snap Auction Engine. All bids legally governed by platform terms.`);

    const buffer = buildPdf14Document(lines);

    return {
      buffer,
      filename,
    };
  }

  static async lockEmdDeposit(auctionId: string, userId: string, input: { depositAmount: number; depositTransactionId?: string }) {
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      throw new AppError('Auction listing not found', 404);
    }

    let registration = await AuctionRegistration.findOne({
      auction: new Types.ObjectId(auctionId),
      user: new Types.ObjectId(userId),
    });

    if (registration && registration.depositPaid && registration.escrowStatus === 'held') {
      throw new AppError('EMD deposit is already locked and approved for this auction', 400);
    }

    if (!registration) {
      registration = new AuctionRegistration({
        auction: new Types.ObjectId(auctionId),
        user: new Types.ObjectId(userId),
      });
    }

    registration.depositPaid = true;
    registration.depositAmount = input.depositAmount;
    registration.depositTransactionId = input.depositTransactionId || `EMD_${Date.now()}`;
    registration.status = 'approved';
    registration.escrowStatus = 'held';
    registration.escrowLockedAt = new Date();

    await registration.save();

    return {
      message: 'EMD escrow deposit locked successfully. Bidder eligibility verified.',
      registration,
    };
  }

  static async getMyAuctionRegistration(auctionId: string, userId: string) {
    const registration = await AuctionRegistration.findOne({
      auction: new Types.ObjectId(auctionId),
      user: new Types.ObjectId(userId),
    });

    return {
      isRegistered: !!registration,
      isApprovedBidder: registration?.status === 'approved' && registration?.depositPaid === true,
      registration: registration || null,
    };
  }

  static async getAuctionRegistrations(auctionId: string, userId: string, userRole: string) {
    const auction = await Auction.findById(auctionId).populate('property');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    const propertyOwner = (auction.property as any)?.owner?.toString();
    if (propertyOwner !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to view registrations for this auction', 403);
    }

    const registrations = await AuctionRegistration.find({
      auction: new Types.ObjectId(auctionId),
    })
      .populate('user', 'name email phone avatar')
      .sort({ createdAt: -1 });

    return {
      auctionId,
      totalRegistrations: registrations.length,
      registrations,
    };
  }

  static async settleEscrow(
    auctionId: string,
    registrationId: string,
    userId: string,
    userRole: string,
    input: { decision: 'refund' | 'release' | 'forfeit'; refundTransactionId?: string }
  ) {
    const auction = await Auction.findById(auctionId).populate('property');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    const propertyOwner = (auction.property as any)?.owner?.toString();
    if (propertyOwner !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to settle escrow for this auction', 403);
    }

    const registration = await AuctionRegistration.findById(registrationId);
    if (!registration) {
      throw new AppError('Auction registration not found', 404);
    }

    if (registration.escrowStatus !== 'held') {
      throw new AppError(`Escrow cannot be settled. Current status is '${registration.escrowStatus}'`, 400);
    }

    const statusMap: Record<'refund' | 'release' | 'forfeit', 'refunded' | 'released' | 'forfeited'> = {
      refund: 'refunded',
      release: 'released',
      forfeit: 'forfeited',
    };

    registration.escrowStatus = statusMap[input.decision];
    registration.escrowReleasedAt = new Date();
    if (input.refundTransactionId) {
      registration.refundTransactionId = input.refundTransactionId;
    }

    await registration.save();

    return {
      message: `EMD escrow settlement completed with status: ${registration.escrowStatus}`,
      registration,
    };
  }

  static async getWonAuctions(userId: string, query: { page?: number | string; limit?: number | string } = {}) {
    if (!userId) {
      throw new AppError('User authentication required', 401);
    }

    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const userObjectId = new Types.ObjectId(userId);
    const filter = {
      status: 'completed',
      $or: [
        { winnerId: userObjectId },
        { highestBidder: userObjectId },
      ],
    };

    const [auctions, total] = await Promise.all([
      Auction.find(filter)
        .populate({
          path: 'property',
          select: 'title price address media location owner',
        })
        .sort({ completedAt: -1, updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Auction.countDocuments(filter),
    ]);

    const formattedData = auctions.map((auction: any) => {
      const prop = auction.property || {};
      const propertyImage =
        (Array.isArray(prop.media) && prop.media[0]?.url) ||
        (Array.isArray(auction.images) && auction.images[0]) ||
        '';

      const locParts = [prop.address?.locality, prop.address?.city, prop.address?.state].filter(Boolean);
      const propertyLocation = locParts.length > 0 ? locParts.join(', ') : (prop.address?.city || '');

      return {
        auctionId: auction._id.toString(),
        property: {
          id: prop._id ? prop._id.toString() : '',
          title: prop.title || auction.title,
          image: propertyImage,
          location: propertyLocation,
        },
        winningBid: auction.winningBidAmount ?? auction.currentHighestBid ?? 0,
        completedAt: auction.completedAt || auction.updatedAt || new Date(),
        nextSteps: 'Awaiting contract generation',
      };
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: formattedData,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  static async completeAuction(auctionId: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(auctionId)) {
      throw new AppError('Invalid auction ID format', 400);
    }
    const auction = await Auction.findById(auctionId).populate('property');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    const propertyOwner = (auction.property as any)?.owner?.toString();
    if (propertyOwner !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: Only the property owner or an admin can mark this auction as complete', 403);
    }

    if (auction.status === 'completed') {
      return auction;
    }

    if (auction.status === 'cancelled') {
      throw new AppError('Cannot complete a cancelled auction', 400);
    }

    const completedAt = new Date();
    auction.status = 'completed';
    auction.completedAt = completedAt;

    const meetsReserve =
      !auction.reservePrice ||
      (auction.currentHighestBid !== undefined && auction.currentHighestBid >= auction.reservePrice);

    if (auction.highestBidder && meetsReserve) {
      auction.winnerId = auction.highestBidder;
      auction.winningBidAmount = auction.currentHighestBid;
    } else {
      auction.winnerId = undefined;
      auction.winningBidAmount = undefined;
    }

    await auction.save();

    const prop = auction.property as any;
    if (prop && prop._id) {
      await Property.updateOne(
        { _id: prop._id, status: 'in-auction' },
        { $set: { status: auction.winnerId ? 'sold' : 'available' } }
      ).catch(() => {});
    }

    // Trigger Notifications
    if (auction.winnerId) {
      const winnerIdStr = auction.winnerId.toString();

      // 1. Send "You won!" in-app notification to the winner
      NotificationService.createNotification(winnerIdStr, {
        title: 'Auction Won!',
        message: `Congratulations! You won the auction for "${auction.title}" with a winning bid of ₹${(auction.winningBidAmount || auction.currentHighestBid).toLocaleString('en-IN')}.`,
        type: 'auction',
      }).catch(() => {});

      // 2. Send branded winning email
      User.findById(winnerIdStr).then((winner) => {
        if (winner && winner.email) {
          const emailData = getAuctionWinnerSettlementEmail({
            winnerName: winner.name,
            auctionTitle: auction.title,
            auctionId: auction._id.toString(),
            winningBid: auction.winningBidAmount || auction.currentHighestBid,
            reservePrice: auction.reservePrice,
          });

          sendEmail({
            to: winner.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});

      // 3. Mark winner's registration record as approved
      await AuctionRegistration.updateOne(
        { auction: auction._id, user: auction.winnerId },
        { $set: { status: 'approved' } }
      ).catch(() => {});
    }

    // 4. Send "Auction closed" notifications to all other registered participants
    try {
      const registrations = await AuctionRegistration.find({
        auction: auction._id,
        ...(auction.winnerId ? { user: { $ne: auction.winnerId } } : {}),
      }).select('user');

      for (const reg of registrations) {
        if (reg.user) {
          NotificationService.createNotification(reg.user.toString(), {
            title: 'Auction Closed',
            message: `The auction for "${auction.title}" has been concluded by the owner.`,
            type: 'auction',
          }).catch(() => {});
        }
      }
    } catch {
      // Continue even if participant notification batch fails
    }

    // 5. Notify Property Owner (In-App & Email)
    if (propertyOwner) {
      NotificationService.createNotification(propertyOwner, {
        title: 'Auction Concluded',
        message: `Your auction for "${auction.title}" has concluded with a winning bid of ₹${(auction.winningBidAmount || auction.currentHighestBid).toLocaleString('en-IN')}.`,
        type: 'system',
      }).catch(() => {});

      User.findById(propertyOwner).then((owner) => {
        if (owner && owner.email) {
          const emailData = getAuctionOwnerConcludedEmail({
            ownerName: owner.name,
            auctionTitle: auction.title,
            auctionId: auction._id.toString(),
            winningBid: auction.winningBidAmount || auction.currentHighestBid,
            status: 'completed',
          });

          sendEmail({
            to: owner.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return auction;
  }

  static async getTopBanks(limitInput?: number, statusInput?: string): Promise<TopBankItem[]> {
    const limit = Math.min(Math.max(Number(limitInput) || 20, 1), 100);

    const matchCondition: Record<string, any> = {
      'bankDetails.name': { $exists: true, $ne: null },
    };

    if (statusInput === 'all') {
      matchCondition.status = { $ne: 'cancelled' };
    } else if (statusInput) {
      matchCondition.status = statusInput;
    } else {
      // Default: active/upcoming auction properties
      matchCondition.status = { $in: ['upcoming', 'active'] };
    }

    const pipeline: any[] = [
      { $match: matchCondition },
      {
        $project: {
          trimmedBankName: { $trim: { input: '$bankDetails.name' } },
        },
      },
      {
        $match: {
          trimmedBankName: { $ne: '' },
        },
      },
      {
        $group: {
          _id: '$trimmedBankName',
          propertyCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          propertyCount: -1,
          _id: 1,
        },
      },
      {
        $limit: limit,
      },
      {
        $project: {
          _id: 0,
          bankName: '$_id',
          propertyCount: 1,
        },
      },
    ];

    const results = await Auction.aggregate(pipeline);

    return results.map((item) => {
      const normalized = (item.bankName || '').trim().toLowerCase();
      const meta = KNOWN_BANK_METADATA[normalized];
      return {
        bankName: item.bankName,
        propertyCount: item.propertyCount,
        ...(meta?.logoUrl ? { logoUrl: meta.logoUrl } : {}),
        ...(meta?.domain ? { domain: meta.domain } : {}),
      };
    });
  }

  static async deleteAuction(auctionId: string, userId: string, userRole: string) {
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }

    if (userRole !== 'admin') {
      throw new AppError('Unauthorized: Only administrators can delete auctions', 403);
    }

    if (auction.property) {
      const propertyId = (auction.property as any)?._id || auction.property;
      await Property.updateOne({ _id: propertyId, status: 'in-auction' }, { $set: { status: 'available' } });
    }

    await Auction.findByIdAndDelete(auctionId);
    return { message: 'Auction deleted successfully' };
  }
}

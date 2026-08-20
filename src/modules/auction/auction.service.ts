import { Auction } from './auction.model';
import { AuctionRegistration } from './auction-registration.model';
import { Property } from '../property/property.model';
import { User } from '../user/user.model';
import { Transaction } from '../payment/transaction.model';
import { CreateAuctionInput, UpdateAuctionInput, PlaceBidInput, AuctionQueryInput } from './auction.validator';
import { AppError, sendEmail } from '../../utils';
import { Types } from 'mongoose';
import { emitAuctionBid } from '../../socket';

export class AuctionService {
  static async createAuction(userId: string, userRole: string, input: CreateAuctionInput) {
    const property = await Property.findById(input.property);
    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only create auctions for your own properties', 403);
    }

    if (input.endTime <= input.startTime) {
      throw new AppError('Auction end time must be after start time', 400);
    }

    const now = new Date();
    const derivedStatus = input.startTime <= now && input.endTime >= now ? 'active' : 'upcoming';

    const auction = await Auction.create({
      ...input,
      property: new Types.ObjectId(input.property),
      currentHighestBid: input.startingBid,
      status: (input as any).status || derivedStatus,
    });

    return auction;
  }


  static async registerForAuction(auctionId: string, userId: string, depositTransactionId?: string) {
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

    return registration;
  }


  static async placeBid(auctionId: string, userId: string, input: PlaceBidInput) {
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
          sendEmail({
            to: prevBidder.email,
            subject: 'You have been outbid on Reality Snap Live Auction',
            text: `Hello ${prevBidder.name},\n\nA new higher bid of ₹${input.bidAmount.toLocaleString('en-IN')} has been placed on the live auction.\n\nVisit the live auction page to place a new bid before time runs out.`,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return updatedAuction;
  }

  static async getAuctions(query: AuctionQueryInput) {
    const filter: Record<string, any> = {};

    if (query.status) {
      filter.status = query.status;
    }

    if (query.property) {
      filter.property = new Types.ObjectId(query.property);
    }

    const skip = (query.page - 1) * query.limit;

    const [auctions, total] = await Promise.all([
      Auction.find(filter)
        .populate('property', 'title price address media')
        .populate('highestBidder', 'name avatar')
        .sort({ startTime: 1 })
        .skip(skip)
        .limit(query.limit),
      Auction.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      auctions,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async getAuctionById(id: string) {
    const auction = await Auction.findById(id)
      .populate('property')
      .populate('highestBidder', 'name avatar');
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }
    return auction;
  }

  static async getMyAuctions(userId: string) {
    const userProperties = await Property.find({ owner: userId }).select('_id');
    const propertyIds = userProperties.map((p) => p._id);

    if (propertyIds.length === 0) {
      return [];
    }

    const auctions = await Auction.find({ property: { $in: propertyIds } })
      .populate('property', 'title price address media')
      .populate('highestBidder', 'name avatar')
      .sort({ createdAt: -1 });

    return auctions;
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
    if (input.status !== undefined) {
      auction.status = input.status;
    } else if (auction.status === 'upcoming') {
      const now = new Date();
      if (auction.startTime <= now && auction.endTime >= now) {
        auction.status = 'active';
      }
    }

    await auction.save();
    return auction;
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
}

import { Property, IPropertyDocument, PROPERTY_EXPIRY_DAYS } from './property.model';
import { User } from '../user/user.model';
import { Project } from '../project/project.model';
import { Builder } from '../builder/builder.model';
import { Agent } from '../agent/agent.model';
import { Auction } from '../auction/auction.model';
import { AuctionService } from '../auction/auction.service';
import { Advertisement } from '../ad/ad.model';
import { Lead } from '../lead/lead.model';
import { SavedSearch } from '../search/saved-search.model';
import { NotificationService } from '../notification/notification.service';
import {
  CreatePropertyInput,
  UpdatePropertyInput,
  SavePropertyDraftInput,
  PublishPropertyInput,
  createPropertySchema,
  PropertyQueryInput,
  SavedPropertiesQueryInput,
  PolygonSearchInput,
  NearbyQueryInput,
  MapQueryInput,
  UpdateStatusInput,
  UpgradeTierInput,
  ReportPropertyInput,
} from './property.validator';
import {
  AppError,
  createSafeSearchRegExp,
  buildPdf14Document,
  validateClosedPolygonRing,
  calculateParcelMetrics,
  normalizePolygonCoordinates,
  sendEmail,
  getPropertySubmittedEmail,
  getSavedSearchMatchesEmail,
  parsePaginationParams,
  buildPaginationMeta,
  buildDeterministicSort,
  cacheInvalidateNamespace,
  CACHE_KEYS,
} from '../../utils';
import { Types } from 'mongoose';


export class PropertyService {
  private static buildPropertyTypeFilter(rawPropertyType: string) {
    const rawType = String(rawPropertyType).toLowerCase().trim();
    if (rawType === 'plot' || rawType === 'land' || rawType === 'plot_land' || rawType === 'plot/land') {
      return {
        $in: [
          'plot',
          'land',
          'residential_plot',
          'commercial_plot',
          'agricultural_land',
          'industrial_plot',
          'farm_land',
        ],
      };
    } else if (rawType === 'commercial') {
      return {
        $in: [
          'commercial',
          'office',
          'shop',
          'warehouse',
          'showroom',
          'coworking',
          'factory',
          'industrial_plot',
          'commercial_plot',
        ],
      };
    } else if (rawType === 'residential') {
      return {
        $in: [
          'residential',
          'apartment',
          'villa',
          'house',
          'independent_house',
          'penthouse',
          'studio',
          'builder_floor',
          'serviced_apartment',
          'farmhouse',
        ],
      };
    }
    return rawPropertyType;
  }

  private static async getSavedPropertyIdSet(userId?: string): Promise<Set<string>> {
    if (!userId) return new Set<string>();
    try {
      const user = await User.findById(userId).select('savedProperties').lean();
      if (user && Array.isArray(user.savedProperties)) {
        return new Set(user.savedProperties.map((id: any) => id.toString()));
      }
    } catch {
      // Ignore user lookup error
    }
    return new Set<string>();
  }

  private static enrichPropertiesWithSaved(
    properties: any[],
    savedIdSet: Set<string>
  ): any[] {
    return properties.map((prop) => {
      const doc = typeof prop.toObject === 'function' ? prop.toObject() : { ...prop };
      doc.isSaved = savedIdSet.has(doc._id.toString());
      if (doc.features) {
        if (doc.bedrooms === undefined && doc.features.bedrooms !== undefined) doc.bedrooms = doc.features.bedrooms;
        if (doc.bathrooms === undefined && doc.features.bathrooms !== undefined) doc.bathrooms = doc.features.bathrooms;
      }
      return doc;
    });
  }

  private static enrichPropertyWithSaved(
    property: any,
    savedIdSet: Set<string>
  ): any {
    const doc = typeof property.toObject === 'function' ? property.toObject() : { ...property };
    doc.isSaved = savedIdSet.has(doc._id.toString());
    if (doc.features) {
      if (doc.bedrooms === undefined && doc.features.bedrooms !== undefined) doc.bedrooms = doc.features.bedrooms;
      if (doc.bathrooms === undefined && doc.features.bathrooms !== undefined) doc.bathrooms = doc.features.bathrooms;
    }
    return doc;
  }

  private static generateSlug(title: string): string {
    const cleanTitle = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 7);
    return `${cleanTitle}-${randomSuffix}`;
  }

  private static async triggerSavedSearchAlerts(property: IPropertyDocument): Promise<void> {
    try {
      const savedSearches = await SavedSearch.find({
        user: { $ne: property.owner },
      });

      for (const search of savedSearches) {
        const filters = search.filters || {};
        let matches = true;

        if (filters.city && filters.city.trim() && property.address?.city) {
          if (!property.address.city.toLowerCase().includes(filters.city.trim().toLowerCase())) {
            matches = false;
          }
        }

        if (matches && filters.locality && filters.locality.trim() && property.address?.locality) {
          if (!property.address.locality.toLowerCase().includes(filters.locality.trim().toLowerCase())) {
            matches = false;
          }
        }

        if (matches && filters.listingType && filters.listingType !== property.listingType) {
          matches = false;
        }

        if (matches && filters.propertyType && filters.propertyType !== property.propertyType) {
          matches = false;
        }

        if (matches && filters.minPrice !== undefined && property.price < Number(filters.minPrice)) {
          matches = false;
        }

        if (matches && filters.maxPrice !== undefined && property.price > Number(filters.maxPrice)) {
          matches = false;
        }

        if (matches) {
          NotificationService.createNotification(search.user.toString(), {
            title: 'New Matching Property!',
            message: `A new property matching your saved search "${search.title}" was just listed: ${property.title} in ${property.address.locality}, ${property.address.city} (₹${property.price.toLocaleString('en-IN')})`,
            type: 'system',
          }).catch(() => {});

          if (search.notifyEmail) {
            User.findById(search.user).then((searchUser) => {
              if (searchUser && searchUser.email) {
                const emailData = getSavedSearchMatchesEmail({
                  recipientName: searchUser.name,
                  searchTitle: search.title,
                  properties: [
                    {
                      id: property._id.toString(),
                      title: property.title,
                      price: property.price,
                      bedrooms: property.features?.bedrooms,
                      areaSqft: property.features?.areaSqFt,
                      locality: property.address?.locality,
                    },
                  ],
                });

                sendEmail({
                  to: searchUser.email,
                  subject: emailData.subject,
                  text: emailData.text,
                  html: emailData.html,
                }).catch(() => {});
              }
            }).catch(() => {});
          }
        }
      }
    } catch {
      // Background alerting failure should not disrupt property creation
    }
  }

  static async createProperty(ownerId: string, input: CreatePropertyInput) {
    const slug = this.generateSlug(input.title);

    if (input.features) {
      if (input.features.floorNumber === undefined && input.features.floor !== undefined) {
        input.features.floorNumber = input.features.floor;
      }
    }

    let parcelAreaSqm = input.parcelAreaSqm;
    let parcelAreaSqFt = input.parcelAreaSqFt;

    if (input.parcelPolygon && input.parcelPolygon.coordinates && input.parcelPolygon.coordinates.length > 0) {
      const ring = input.parcelPolygon.coordinates[0];
      const validation = validateClosedPolygonRing(ring);
      if (!validation.isValid) {
        throw new AppError(validation.error || 'Invalid parcel polygon coordinates', 400);
      }
      const metrics = calculateParcelMetrics(input.parcelPolygon.coordinates);
      parcelAreaSqm = metrics.sqm;
      parcelAreaSqFt = metrics.sqft;
    }

    const expiresAt = new Date(Date.now() + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const property = await Property.create({
      ...input,
      parcelAreaSqm,
      parcelAreaSqFt,
      slug,
      owner: new Types.ObjectId(ownerId),
      builder: input.builder ? new Types.ObjectId(input.builder) : undefined,
      project: input.project ? new Types.ObjectId(input.project) : undefined,
      expiresAt,
    });

    // Send property submission confirmation email to owner
    User.findById(ownerId).then((user) => {
      if (user && user.email) {
        const emailData = getPropertySubmittedEmail({
          ownerName: user.name,
          propertyTitle: property.title,
          propertyId: property._id.toString(),
          locality: property.address?.locality,
          city: property.address?.city,
        });

        sendEmail({
          to: user.email,
          subject: emailData.subject,
          text: emailData.text,
          html: emailData.html,
        }).catch(() => {});
      }
    }).catch(() => {});

    // Trigger asynchronous saved search match alerts
    this.triggerSavedSearchAlerts(property).catch(() => {});

    return property;
  }

  static async saveDraft(userId: string, input: SavePropertyDraftInput, targetDraftId?: string) {
    const draftId = targetDraftId || input.draftId;

    if (draftId && Types.ObjectId.isValid(draftId)) {
      const existingDraft = await Property.findById(draftId);
      if (!existingDraft) {
        throw new AppError('Draft property listing not found', 404);
      }

      if (existingDraft.owner.toString() !== userId) {
        throw new AppError('Unauthorized: You can only update your own draft property listing', 403);
      }

      const { draftId: _ignored, ...fieldsToUpdate } = input;

      if (fieldsToUpdate.address) {
        existingDraft.address = {
          ...existingDraft.address,
          ...fieldsToUpdate.address,
        };
        delete fieldsToUpdate.address;
      }

      if (fieldsToUpdate.features) {
        existingDraft.features = {
          ...existingDraft.features,
          ...fieldsToUpdate.features,
        };
        delete fieldsToUpdate.features;
      }

      Object.assign(existingDraft, fieldsToUpdate);
      existingDraft.status = 'draft';
      await existingDraft.save();
      return existingDraft;
    }

    const { draftId: _ignored, ...fields } = input;
    const newDraft = new Property({
      ...fields,
      status: 'draft',
      owner: new Types.ObjectId(userId),
    });

    await newDraft.save();
    return newDraft;
  }

  static async publishDraft(propertyId: string, userId: string, userRole: string, fullData?: any) {
    if (!Types.ObjectId.isValid(propertyId)) {
      throw new AppError('Invalid property ID format', 400);
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only publish your own property listing', 403);
    }

    if (property.status !== 'draft') {
      throw new AppError(`Cannot publish property: listing is already marked as ${property.status}`, 400);
    }

    if (fullData && typeof fullData === 'object') {
      const { draftId: _ignored, ...fields } = fullData;
      if (fields.address) {
        property.address = { ...property.address, ...fields.address };
        delete fields.address;
      }
      if (fields.features) {
        property.features = { ...property.features, ...fields.features };
        delete fields.features;
      }
      Object.assign(property, fields);
    }

    // Validate that all required publication fields are present
    const validationObject: Record<string, any> = {
      title: property.title,
      description: property.description,
      price: property.price,
      listingType: property.listingType,
      propertyType: property.propertyType,
      propertySubType: property.propertySubType,
      address: property.address,
      features: property.features,
      amenities: property.amenities || [],
      media: property.media || [],
      videoUrl: property.videoUrl,
      virtualTourUrl: property.virtualTourUrl,
      ownershipDocument: property.ownershipDocument,
      builder: property.builder?.toString(),
      project: property.project?.toString(),
      reraNumber: property.reraNumber,
    };

    const parsed = createPropertySchema.safeParse(validationObject);
    if (!parsed.success) {
      const errorMessages = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
      throw new AppError(`Cannot publish draft due to missing required fields: ${errorMessages}`, 400);
    }

    if (!property.slug || property.slug.startsWith('draft-prop-')) {
      property.slug = await this.generateSlug(property.title);
    }

    property.status = 'available';
    property.expiresAt = new Date(Date.now() + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    await property.save();

    const userPromise = User.findById(userId);
    if (userPromise && typeof (userPromise as any).then === 'function') {
      (userPromise as any).then((user: any) => {
        if (user && user.email) {
          const emailData = getPropertySubmittedEmail({
            ownerName: user.name,
            propertyTitle: property.title,
            propertyId: property._id.toString(),
            locality: property.address?.locality,
            city: property.address?.city,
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

    this.triggerSavedSearchAlerts(property).catch(() => {});

    return property;
  }

  static async getProperties(query: PropertyQueryInput, currentUserId?: string) {
    const filter: Record<string, any> = {};

    if (query.status) {
      if (query.status === 'draft') {
        filter.status = 'draft';
        filter.owner = currentUserId ? new Types.ObjectId(currentUserId) : new Types.ObjectId();
      } else if (query.status !== 'all') {
        filter.status = query.status;
      }
    } else {
      filter.status = 'available';
    }

    if (query.city) {
      filter['address.city'] = createSafeSearchRegExp(query.city);
    }

    if (query.locality) {
      filter['address.locality'] = createSafeSearchRegExp(query.locality);
    }

    if (query.listingType) {
      if (query.listingType === 'sale' || query.listingType === 'sell' || query.listingType === 'buy') {
        filter.listingType = { $in: ['sale', 'sell', 'buy'] };
      } else {
        filter.listingType = query.listingType;
      }
    }

    if (query.propertyType) {
      filter.propertyType = this.buildPropertyTypeFilter(query.propertyType);
    }

    if (query.propertySubType) {
      filter.propertySubType = query.propertySubType;
    }

    if (query.furnishing) {
      filter['features.furnishing'] = query.furnishing;
    }

    if (query.possessionStatus) {
      filter['features.possessionStatus'] = createSafeSearchRegExp(query.possessionStatus);
    }

    if (query.isVerified !== undefined) {
      filter.isVerified = query.isVerified;
    }

    if (query.project) {
      filter.project = new Types.ObjectId(query.project);
    }

    if (query.builder) {
      filter.builder = new Types.ObjectId(query.builder);
    }

    if (query.agentId) {
      if (Types.ObjectId.isValid(query.agentId)) {
        const agentDoc = await Agent.findById(query.agentId).select('user');
        if (agentDoc && agentDoc.user) {
          filter.owner = agentDoc.user;
        } else {
          filter.owner = new Types.ObjectId(query.agentId);
        }
      }
    }

    if (query.bedrooms !== undefined) {
      filter['features.bedrooms'] = query.bedrooms;
    }

    if (query.bathrooms !== undefined) {
      filter['features.bathrooms'] = query.bathrooms;
    }

    if (query.minAreaSqFt !== undefined || query.maxAreaSqFt !== undefined) {
      filter['features.areaSqFt'] = {};
      if (query.minAreaSqFt !== undefined) filter['features.areaSqFt'].$gte = query.minAreaSqFt;
      if (query.maxAreaSqFt !== undefined) filter['features.areaSqFt'].$lte = query.maxAreaSqFt;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {};
      if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
      if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
    }

    const andConditions: any[] = [];

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      andConditions.push({
        $or: [
          { title: safeRegex },
          { description: safeRegex },
          { 'address.city': safeRegex },
          { 'address.locality': safeRegex },
        ]
      });
    }

    if (query.polygon) {
      const polyResult = normalizePolygonCoordinates(query.polygon);
      if (polyResult.isValid && polyResult.coordinates) {
        andConditions.push({
          $or: [
            {
              location: {
                $geoWithin: {
                  $geometry: {
                    type: 'Polygon',
                    coordinates: polyResult.coordinates,
                  },
                },
              },
            },
            {
              parcelPolygon: {
                $geoIntersects: {
                  $geometry: {
                    type: 'Polygon',
                    coordinates: polyResult.coordinates,
                  },
                },
              },
            },
          ]
        });
      }
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    if (query.nearLat !== undefined && query.nearLng !== undefined) {
      const radiusInMeters = (query.radiusKm || 10) * 1000;
      filter.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [query.nearLng, query.nearLat],
          },
          $maxDistance: radiusInMeters,
        },
      };
    }

    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (query.sort === 'price_asc') sortOption = { price: 1 };
    else if (query.sort === 'price_desc') sortOption = { price: -1 };
    else if (query.sort === 'views') sortOption = { views: -1 };

    const skip = (query.page - 1) * query.limit;

    const countFilter: any = { ...filter };
    if (countFilter.location && (countFilter.location as any).$near) {
      const radiusInRadians = (query.radiusKm || 10) / 6378.1;
      countFilter.location = {
        $geoWithin: {
          $centerSphere: [[query.nearLng, query.nearLat], radiusInRadians],
        },
      };
    }

    const deterministicSort = buildDeterministicSort(sortOption);

    const [properties, total, savedSet] = await Promise.all([
      Property.find(filter)
        .populate('owner', 'name email phone avatar customId')
        .sort(deterministicSort)
        .skip(skip)
        .limit(query.limit),
      Property.countDocuments(countFilter),
      this.getSavedPropertyIdSet(currentUserId),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      properties: this.enrichPropertiesWithSaved(properties, savedSet),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async searchPropertiesByPolygon(input: PolygonSearchInput, currentUserId?: string) {
    const polyResult = normalizePolygonCoordinates(input.polygon);
    if (!polyResult.isValid || !polyResult.coordinates) {
      throw new AppError(polyResult.error || 'Invalid polygon boundary coordinates', 400);
    }

    const filter: Record<string, any> = {
      status: 'available',
      $or: [
        {
          location: {
            $geoWithin: {
              $geometry: {
                type: 'Polygon',
                coordinates: polyResult.coordinates,
              },
            },
          },
        },
        {
          parcelPolygon: {
            $geoIntersects: {
              $geometry: {
                type: 'Polygon',
                coordinates: polyResult.coordinates,
              },
            },
          },
        },
      ],
    };

    if (input.city && input.city.trim()) {
      filter['address.city'] = createSafeSearchRegExp(input.city.trim());
    }

    if (input.locality && input.locality.trim()) {
      filter['address.locality'] = createSafeSearchRegExp(input.locality.trim());
    }

    if (input.listingType) {
      if (input.listingType === 'sale' || input.listingType === 'sell' || input.listingType === 'buy') {
        filter.listingType = { $in: ['sale', 'sell', 'buy'] };
      } else {
        filter.listingType = input.listingType;
      }
    }

    if (input.propertyType) {
      filter.propertyType = this.buildPropertyTypeFilter(input.propertyType);
    }

    if (input.bedrooms !== undefined) {
      filter['features.bedrooms'] = input.bedrooms;
    }

    if (input.furnishing) {
      filter['features.furnishing'] = input.furnishing;
    }

    if (input.possessionStatus && input.possessionStatus.trim()) {
      filter['features.possessionStatus'] = createSafeSearchRegExp(input.possessionStatus.trim());
    }

    if (input.isVerified !== undefined) {
      filter.isVerified = input.isVerified;
    }

    if (input.minPrice !== undefined || input.maxPrice !== undefined) {
      filter.price = {};
      if (input.minPrice !== undefined) filter.price.$gte = input.minPrice;
      if (input.maxPrice !== undefined) filter.price.$lte = input.maxPrice;
    }

    const limit = input.limit || 50;

    const [properties, savedSet] = await Promise.all([
      Property.find(filter)
        .populate('owner', 'name email phone avatar customId')
        .populate('builder', 'name slug logo')
        .populate('project', 'name slug')
        .sort({ createdAt: -1 })
        .limit(limit),
      this.getSavedPropertyIdSet(currentUserId),
    ]);

    return {
      total: properties.length,
      polygon: {
        type: 'Polygon',
        coordinates: polyResult.coordinates,
      },
      properties: this.enrichPropertiesWithSaved(properties, savedSet),
    };
  }

  static async getExploreBundle(city?: string) {
    const propertyMatch: Record<string, any> = {
      status: 'available',
      $or: [{ listingTier: { $in: ['featured', 'premium'] } }, { isFeatured: true }],
    };
    const projectMatch: Record<string, any> = {
      status: { $in: ['upcoming', 'under_construction', 'ready_to_move'] },
      isFeatured: true,
    };
    const locationMatch: Record<string, any> = { status: 'available' };

    if (city && city.trim()) {
      const safeCityRegex = createSafeSearchRegExp(city.trim());
      propertyMatch['address.city'] = safeCityRegex;
      projectMatch['address.city'] = safeCityRegex;
      locationMatch['address.city'] = safeCityRegex;
    }

    const [
      featuredProperties,
      featuredProjects,
      topBuilders,
      liveAuctions,
      hotLocations,
      heroBanners,
      stats,
    ] = await Promise.all([
      Property.find(propertyMatch)
        .populate('owner', 'name email phone avatar customId')
        .populate('builder', 'name slug logo')
        .populate('project', 'name slug')
        .sort({ createdAt: -1 })
        .limit(6),
      Project.find(projectMatch)
        .populate('builder', 'name slug logo')
        .sort({ createdAt: -1 })
        .limit(4),
      Builder.find({ isVerified: true })
        .sort({ rating: -1, totalProjects: -1 })
        .select('name slug logo city rating totalProjects completedProjects isVerified')
        .limit(4),
      Auction.find({ status: { $in: ['active', 'upcoming'] } })
        .populate({
          path: 'property',
          select: 'title slug price address media propertyType listingType features',
        })
        .sort({ status: 1, startTime: 1 })
        .limit(4),
      Property.aggregate([
        { $match: locationMatch },
        {
          $group: {
            _id: { locality: '$address.locality', city: '$address.city' },
            count: { $sum: 1 },
            avgPrice: { $avg: '$price' },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 6 },
        {
          $project: {
            _id: 0,
            locality: '$_id.locality',
            city: '$_id.city',
            count: 1,
            avgPrice: { $round: ['$avgPrice', 0] },
            minPrice: 1,
            maxPrice: 1,
          },
        },
      ]),
      Advertisement.find({
        placement: 'hero_banner',
        status: 'active',
        endDate: { $gte: new Date() },
      })
        .select('title imageUrl targetUrl placement tier')
        .limit(3),
      Promise.all([
        Property.countDocuments({ status: 'available' }),
        Project.countDocuments(),
        Builder.countDocuments({ isVerified: true }),
        Auction.countDocuments({ status: 'active' }),
      ]).then(([totalProperties, totalProjects, verifiedBuilders, activeAuctions]) => ({
        totalProperties,
        totalProjects,
        verifiedBuilders,
        activeAuctions,
      })),
    ]);

    return {
      featuredProperties,
      featuredProjects,
      topBuilders,
      liveAuctions,
      hotLocations,
      heroBanners,
      stats,
    };
  }

  static async getFeaturedProperties(limit = 10, currentUserId?: string) {
    let properties = await Property.find({
      $or: [{ listingTier: { $in: ['featured', 'premium'] } }, { isFeatured: true }],
      status: 'available',
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('owner', 'name email phone avatar customId');

    // Graceful fallback: If no properties are explicitly flagged as featured, return top available properties
    if (properties.length === 0) {
      properties = await Property.find({ status: 'available' })
        .sort({ views: -1, rating: -1, createdAt: -1 })
        .limit(limit)
        .populate('owner', 'name email phone avatar customId');
    }

    const savedSet = await this.getSavedPropertyIdSet(currentUserId);
    return this.enrichPropertiesWithSaved(properties, savedSet);
  }

  static async getNearbyProperties(input: NearbyQueryInput, currentUserId?: string) {
    const radiusInMeters = (input.maxDistanceKm || 10) * 1000;
    const [properties, savedSet] = await Promise.all([
      Property.find({
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [input.lng, input.lat],
            },
            $maxDistance: radiusInMeters,
          },
        },
        status: 'available',
      })
        .limit(20)
        .populate('owner', 'name email phone avatar customId'),
      this.getSavedPropertyIdSet(currentUserId),
    ]);

    return this.enrichPropertiesWithSaved(properties, savedSet);
  }

  static async getMapProperties(input: MapQueryInput) {
    const properties = await Property.find({
      'location.coordinates': {
        $geoWithin: {
          $box: [
            [input.swLng, input.swLat],
            [input.neLng, input.neLat],
          ],
        },
      },
      status: 'available',
    }).select('title price location address propertyType listingType listingTier');

    return properties;
  }

  static async compareProperties(idsString: string, currentUserId?: string) {
    const ids = idsString.split(',').map((id) => id.trim()).filter(Boolean);
    if (ids.length < 2 || ids.length > 4) {
      throw new AppError('Minimum 2 and maximum 4 property IDs are required for comparison', 400);
    }

    const validObjectIds = ids.filter((id) => Types.ObjectId.isValid(id));
    if (validObjectIds.length !== ids.length) {
      throw new AppError('One or more property IDs are invalid', 400);
    }

    const [properties, savedSet] = await Promise.all([
      Property.find({ _id: { $in: validObjectIds } }).populate('owner', 'name email phone customId'),
      this.getSavedPropertyIdSet(currentUserId),
    ]);

    if (properties.length < 2) {
      throw new AppError('At least 2 valid properties were not found for comparison', 404);
    }
    return this.enrichPropertiesWithSaved(properties, savedSet);
  }

  static async getLocalityStats(city?: string, locality?: string) {
    const match: Record<string, any> = { status: 'available' };
    if (city) match['address.city'] = createSafeSearchRegExp(city);
    if (locality) match['address.locality'] = createSafeSearchRegExp(locality);

    const stats = await Property.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$address.locality',
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
          avgAreaSqFt: { $avg: '$features.areaSqFt' },
          totalProperties: { $sum: 1 },
        },
      },
      { $sort: { totalProperties: -1 } },
      { $limit: 20 },
    ]);

    return stats;
  }

  static async getMyListings(ownerId: string, queryParams?: Record<string, any>) {
    const { page, limit, skip } = parsePaginationParams(queryParams, 10, 50);
    const sort = buildDeterministicSort({ createdAt: -1 });
    const filter = { owner: ownerId };

    const [properties, total] = await Promise.all([
      Property.find(filter).sort(sort).skip(skip).limit(limit),
      Property.countDocuments(filter),
    ]);

    const propertyIds = properties.map((p) => p._id);
    const leadCounts = propertyIds.length > 0
      ? await Lead.aggregate([
          { $match: { property: { $in: propertyIds } } },
          { $group: { _id: '$property', count: { $sum: 1 } } },
        ])
      : [];

    const leadMap = new Map<string, number>(
      leadCounts.map((item: any) => [item._id.toString(), item.count])
    );

    const propertiesWithLeads = properties.map((p: any) => {
      const doc = typeof p.toObject === 'function' ? p.toObject() : { ...p };
      const leads = leadMap.get(doc._id.toString()) || 0;
      return {
        ...doc,
        leads,
        leadsCount: leads,
      };
    });

    return {
      properties: propertiesWithLeads,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  static async getSavedProperties(userId: string, query?: SavedPropertiesQueryInput) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 10;
    const category = query?.category || 'all';
    const sortBy = query?.sortBy || 'newest';
    const search = query?.search;

    const user = await User.findById(userId).select('savedProperties').lean();
    if (!user) throw new AppError('User not found', 404);

    const rawSavedIds = (user.savedProperties || []).map((id: any) =>
      typeof id === 'string' ? new Types.ObjectId(id) : id
    );

    if (rawSavedIds.length === 0) {
      return {
        properties: [],
        stats: {
          total: 0,
          buy: 0,
          rent: 0,
          newProjects: 0,
          commercial: 0,
        },
        meta: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
      };
    }

    const commercialTypes = [
      'commercial',
      'office',
      'shop',
      'warehouse',
      'commercial_plot',
    ];

    // 1. Compute category stats across ALL saved properties
    const allSavedDocs = await Property.find({ _id: { $in: rawSavedIds } })
      .select('_id listingType propertyType project builder propertySubType')
      .lean();

    let buyCount = 0;
    let rentCount = 0;
    let newProjectsCount = 0;
    let commercialCount = 0;

    for (const doc of allSavedDocs) {
      const lType = String(doc.listingType || '').toLowerCase();
      const pType = String(doc.propertyType || '').toLowerCase();
      const isCommercial = commercialTypes.includes(pType);
      const isProject = Boolean(doc.project || doc.builder || doc.propertySubType === 'new_launch');
      const isRent = lType === 'rent' || lType === 'lease';
      const isBuy = (lType === 'sale' || lType === 'buy') && !isCommercial;

      if (isCommercial) {
        commercialCount++;
      }
      if (isProject) {
        newProjectsCount++;
      }
      if (isRent) {
        rentCount++;
      }
      if (isBuy) {
        buyCount++;
      }
    }

    const stats = {
      total: allSavedDocs.length,
      buy: buyCount,
      rent: rentCount,
      newProjects: newProjectsCount,
      commercial: commercialCount,
    };

    // 2. Build Category filter
    const filter: Record<string, any> = {
      _id: { $in: rawSavedIds },
    };

    const cat = (category || 'all').toLowerCase();
    if (cat === 'buy' || cat === 'sale') {
      filter.listingType = { $in: ['sale', 'buy'] };
      filter.propertyType = { $nin: commercialTypes };
    } else if (cat === 'rent' || cat === 'lease') {
      filter.listingType = { $in: ['rent', 'lease'] };
    } else if (cat === 'new_projects' || cat === 'newprojects') {
      filter.$or = [
        { project: { $ne: null } },
        { builder: { $ne: null } },
        { propertySubType: 'new_launch' },
      ];
    } else if (cat === 'commercial') {
      filter.propertyType = { $in: commercialTypes };
    }

    if (search && search.trim()) {
      const safeRegex = createSafeSearchRegExp(search.trim());
      const searchOr = [
        { title: safeRegex },
        { description: safeRegex },
        { 'address.city': safeRegex },
        { 'address.locality': safeRegex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    // 3. Sorting
    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortBy === 'price_asc') sortOption = { price: 1 };
    else if (sortBy === 'price_desc') sortOption = { price: -1 };
    else if (sortBy === 'views') sortOption = { views: -1 };

    // 4. Pagination
    const skip = (page - 1) * limit;

    const [matchingProperties, totalFiltered] = await Promise.all([
      Property.find(filter)
        .populate('owner', 'name email phone avatar customId')
        .populate('builder', 'name slug logo')
        .populate('project', 'name slug')
        .sort(sortOption)
        .skip(skip)
        .limit(limit),
      Property.countDocuments(filter),
    ]);

    const enrichedProperties = matchingProperties.map((p: any) => {
      const doc = typeof p.toObject === 'function' ? p.toObject() : { ...p };
      doc.isSaved = true;
      doc.bedrooms = doc.bedrooms ?? doc.features?.bedrooms ?? 0;
      doc.bathrooms = doc.bathrooms ?? doc.features?.bathrooms ?? 0;
      doc.propertyType = doc.propertyType || doc.propertySubType || 'property';
      return doc;
    });

    return {
      properties: enrichedProperties,
      stats,
      meta: {
        page,
        limit,
        total: totalFiltered,
        totalPages: Math.ceil(totalFiltered / limit),
      },
    };
  }

  static async getListingAnalytics(propertyId: string, userId: string, userRole: string) {
    const property = await Property.findById(propertyId);
    if (!property) throw new AppError('Property not found', 404);

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized access to listing analytics', 403);
    }

    return {
      propertyId: property._id,
      title: property.title,
      views: property.views,
      reportsCount: property.reportsCount,
      status: property.status,
      createdAt: property.createdAt,
    };
  }

  static async updateListingStatus(propertyId: string, userId: string, userRole: string, input: UpdateStatusInput) {
    const property = await Property.findById(propertyId);
    if (!property) throw new AppError('Property not found', 404);

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only update your own listing status', 403);
    }

    // Check if property is currently under an active auction
    if (input.status !== 'in-auction' && property.status === 'in-auction') {
      const activeAuction = await Auction.findOne({
        property: property._id,
        status: 'active',
      });

      if (activeAuction && input.status !== 'sold') {
        throw new AppError('Cannot modify listing status: Property has an active live auction in progress. Conclude or cancel the auction first.', 400);
      }
    }

    // If reactivating an expired listing or one whose expiry has elapsed, refresh expiresAt for 45 days
    if (input.status === 'available' && (property.status === 'expired' || !property.expiresAt || property.expiresAt <= new Date())) {
      property.expiresAt = new Date(Date.now() + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    }

    property.status = input.status as any;
    await property.save();

    if (input.status === 'sold' || input.status === 'rented') {
      try {
        const query = User.find({ savedProperties: property._id });
        if (query && typeof query.select === 'function') {
          query.select('_id').then((savedUsers) => {
            if (Array.isArray(savedUsers)) {
              for (const u of savedUsers) {
                NotificationService.createNotification(u._id.toString(), {
                  title: 'Saved Property Status Update',
                  message: `A property in your saved list "${property.title}" has been marked as ${input.status}.`,
                  type: 'system',
                }).catch(() => {});
              }
            }
          }).catch(() => {});
        }
      } catch {
        // Non-blocking notification dispatch
      }
    }

    return property;
  }

  static async renewProperty(propertyId: string, userId: string, userRole: string) {
    const property = await Property.findById(propertyId);
    if (!property) throw new AppError('Property not found', 404);

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only renew your own property listing', 403);
    }

    property.status = 'available';
    property.expiresAt = new Date(Date.now() + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    await property.save();

    NotificationService.createNotification(userId, {
      title: 'Listing Renewed Successfully',
      message: `Your property listing "${property.title}" has been renewed for 45 days. It is now active on Reality Snap until ${property.expiresAt.toLocaleDateString('en-IN')}.`,
      type: 'property_update',
      link: `/properties/${property._id}`,
    }).catch(() => {});

    return property;
  }

  /**
   * Relists an expired property by creating a BRAND NEW property listing document.
   * Preserves the original expired property for historical tracking and auditing.
   * Assigns a fresh 45-day validity period and links back via relistedFrom.
   */
  static async relistProperty(propertyId: string, userId: string, userRole: string) {
    const original = await Property.findById(propertyId);
    if (!original) throw new AppError('Original property listing not found', 404);

    if (original.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only relist your own property listing', 403);
    }

    const uniqueSuffix = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const newSlug = `${original.slug.split('-relist')[0]}-relist-${uniqueSuffix}`;

    const newPropertyData: any = original.toObject();
    delete newPropertyData._id;
    delete newPropertyData.createdAt;
    delete newPropertyData.updatedAt;
    delete newPropertyData.__v;

    newPropertyData.slug = newSlug;
    newPropertyData.status = 'available';
    newPropertyData.views = 0;
    newPropertyData.reportsCount = 0;
    newPropertyData.relistedFrom = original._id;
    newPropertyData.relistedAt = new Date();
    newPropertyData.expiresAt = new Date(Date.now() + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const newProperty = await Property.create(newPropertyData);

    // Keep original property archived as expired if not already marked
    if (original.status !== 'expired') {
      original.status = 'expired';
      await original.save();
    }

    await cacheInvalidateNamespace(CACHE_KEYS.propertyList);

    NotificationService.createNotification(userId, {
      title: 'Property Relisted Successfully',
      message: `Your property "${newProperty.title}" has been relisted as a new listing with a fresh 45-day active period until ${newProperty.expiresAt?.toLocaleDateString('en-IN')}.`,
      type: 'property_update',
      link: `/properties/${newProperty._id}`,
    }).catch(() => {});

    return newProperty;
  }

  /**
   * Calculates dynamic completion percentage for a property listing.
   */
  static calculatePropertyCompletion(property: IPropertyDocument | any): {
    percentage: number;
    breakdown: {
      basicInfo: number;
      location: number;
      pricing: number;
      media: number;
      featuresAndAmenities: number;
    };
    missingFields: string[];
  } {
    let score = 0;
    const missing: string[] = [];

    // 1. Basic Info (Max 25)
    let basicScore = 0;
    if (property.title && property.title.length >= 5) basicScore += 10;
    else missing.push('Title (min 5 chars)');
    if (property.description && property.description.length >= 10) basicScore += 10;
    else missing.push('Description (min 10 chars)');
    if (property.listingType && property.propertyType) basicScore += 5;
    else missing.push('Property / Listing Type');
    score += basicScore;

    // 2. Location (Max 20)
    let locationScore = 0;
    if (property.address?.locality && property.address?.city) locationScore += 10;
    else missing.push('City & Locality');
    if (property.location?.coordinates && property.location.coordinates.length === 2 && (property.location.coordinates[0] !== 0 || property.location.coordinates[1] !== 0)) {
      locationScore += 10;
    } else if (property.address?.street || property.address?.pincode) {
      locationScore += 5;
      missing.push('Map Location Pin');
    } else {
      missing.push('Map Location Coordinates');
    }
    score += locationScore;

    // 3. Pricing (Max 20)
    let priceScore = 0;
    if (property.price && property.price > 0) priceScore += 15;
    else missing.push('Price');
    if (property.priceSheetUrl) priceScore += 5;
    score += priceScore;

    // 4. Media (Max 20)
    let mediaScore = 0;
    const mediaCount = Array.isArray(property.media) ? property.media.length : 0;
    if (mediaCount >= 5) mediaScore += 20;
    else if (mediaCount >= 1) {
      mediaScore += 10;
      missing.push('Additional Property Photos (at least 5 recommended)');
    } else {
      missing.push('Property Photos');
    }
    score += mediaScore;

    // 5. Features, Amenities & Highlights (Max 15)
    let featScore = 0;
    if (property.features?.areaSqFt > 0) featScore += 5;
    else missing.push('Area (Sq. Ft.)');
    if (Array.isArray(property.amenities) && property.amenities.length > 0) featScore += 5;
    else missing.push('Amenities');
    if (property.briefing || (Array.isArray(property.highlights) && property.highlights.length > 0)) featScore += 5;
    score += featScore;

    const percentage = Math.min(100, Math.round(score));

    return {
      percentage,
      breakdown: {
        basicInfo: basicScore,
        location: locationScore,
        pricing: priceScore,
        media: mediaScore,
        featuresAndAmenities: featScore,
      },
      missingFields: missing,
    };
  }

  static async upgradeListing(propertyId: string, userId: string, userRole: string, input: UpgradeTierInput) {
    const property = await Property.findById(propertyId);
    if (!property) throw new AppError('Property not found', 404);

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only upgrade your own property listing', 403);
    }

    property.listingTier = input.listingTier;
    if (input.listingTier === 'featured' || input.listingTier === 'premium') {
      property.isFeatured = true;
    }
    await property.save();
    return property;
  }

  static async reportProperty(propertyId: string, _userId: string, _input: ReportPropertyInput) {
    const property = await Property.findById(propertyId);
    if (!property) throw new AppError('Property not found', 404);

    property.reportsCount = (property.reportsCount || 0) + 1;
    await property.save();

    return { message: 'Property reported successfully for review' };
  }

  static async getPropertyById(id: string, currentUserId?: string) {
    const isObjectId = Types.ObjectId.isValid(id);
    const query = isObjectId ? { _id: id } : { slug: id };
    
    const [property, savedSet] = await Promise.all([
      Property.findOne(query)
        .populate('owner', 'name email phone avatar customId')
        .populate('builder', 'name slug logo')
        .populate('project', 'name slug'),
      this.getSavedPropertyIdSet(currentUserId),
    ]);

    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    // User-scoped isolation: Draft properties can only be viewed by their owner
    if (property.status === 'draft') {
      const ownerId = (property.owner as any)?._id?.toString() || property.owner?.toString();
      if (!currentUserId || ownerId !== currentUserId) {
        throw new AppError('Property listing not found', 404);
      }
    }

    // Atomic out-of-band view count increment
    Property.updateOne({ _id: property._id }, { $inc: { views: 1 } }).exec();

    return this.enrichPropertyWithSaved(property, savedSet);
  }

  static async updateProperty(id: string, userId: string, userRole: string, input: UpdatePropertyInput) {
    const property = await Property.findById(id);
    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only edit your own property listings', 403);
    }

    if (input.features) {
      if (input.features.floorNumber === undefined && input.features.floor !== undefined) {
        input.features.floorNumber = input.features.floor;
      }
    }

    if (input.parcelPolygon && input.parcelPolygon.coordinates && input.parcelPolygon.coordinates.length > 0) {
      const ring = input.parcelPolygon.coordinates[0];
      const validation = validateClosedPolygonRing(ring);
      if (!validation.isValid) {
        throw new AppError(validation.error || 'Invalid parcel polygon coordinates', 400);
      }
      const metrics = calculateParcelMetrics(input.parcelPolygon.coordinates);
      input.parcelAreaSqm = metrics.sqm;
      input.parcelAreaSqFt = metrics.sqft;
    }

    Object.assign(property, input);
    await property.save();

    return property;
  }

  static async deleteProperty(id: string, userId: string, userRole: string) {
    const property = await Property.findById(id);
    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only delete your own property listings', 403);
    }

    await Property.deleteOne({ _id: id });
  }

  static async getTopBanks(limit?: number, status?: string) {
    return AuctionService.getTopBanks(limit, status);
  }

  static async getSimilarProperties(idOrSlug: string, limit = 6, currentUserId?: string) {
    const isObjectId = Types.ObjectId.isValid(idOrSlug);
    const targetQuery = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
    const target = await Property.findOne(targetQuery);

    if (!target) {
      throw new AppError('Target property not found', 404);
    }

    const maxResults = Math.min(Math.max(Number(limit) || 6, 1), 20);

    // Criteria: same city, same listingType, available status, excluding target property
    const baseFilter: Record<string, any> = {
      _id: { $ne: target._id },
      status: 'available',
      listingType: target.listingType,
      'address.city': target.address.city,
    };

    // Primary search: matching propertyType and +/- 30% price range
    const primaryFilter = {
      ...baseFilter,
      propertyType: target.propertyType,
      price: {
        $gte: Math.round(target.price * 0.7),
        $lte: Math.round(target.price * 1.3),
      },
    };

    let properties = await Property.find(primaryFilter)
      .sort({ listingTier: -1, views: -1, createdAt: -1 })
      .limit(maxResults)
      .populate('owner', 'name email phone avatar customId')
      .populate('builder', 'name slug logo')
      .populate('project', 'name slug');

    // Fallback: If fewer than 3 properties found, relax price constraint
    if (properties.length < 3) {
      const existingIds = properties.map((p) => p._id);
      const relaxedFilter = {
        ...baseFilter,
        _id: { $nin: [target._id, ...existingIds] },
        propertyType: target.propertyType,
      };

      const additional = await Property.find(relaxedFilter)
        .sort({ views: -1, createdAt: -1 })
        .limit(maxResults - properties.length)
        .populate('owner', 'name email phone avatar customId')
        .populate('builder', 'name slug logo')
        .populate('project', 'name slug');

      properties = [...properties, ...additional];
    }

    // Secondary fallback: If still fewer than 3, relax propertyType to same city
    if (properties.length < 3) {
      const existingIds = properties.map((p) => p._id);
      const cityFilter = {
        ...baseFilter,
        _id: { $nin: [target._id, ...existingIds] },
      };

      const additional = await Property.find(cityFilter)
        .sort({ views: -1, createdAt: -1 })
        .limit(maxResults - properties.length)
        .populate('owner', 'name email phone avatar customId')
        .populate('builder', 'name slug logo')
        .populate('project', 'name slug');

      properties = [...properties, ...additional];
    }

    const savedSet = await this.getSavedPropertyIdSet(currentUserId);
    return this.enrichPropertiesWithSaved(properties, savedSet);
  }

  static async generateBrochure(idOrSlug: string): Promise<{ buffer: Buffer; filename: string }> {
    const isObjectId = Types.ObjectId.isValid(idOrSlug);
    const query = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };

    const property = await Property.findOne(query)
      .populate('owner', 'name email phone customId')
      .populate('builder', 'name')
      .populate('project', 'name');

    if (!property) {
      throw new AppError('Property not found for brochure generation', 404);
    }

    const cleanTitle = property.title.replace(/[^a-zA-Z0-9 ]/g, '');
    const filename = `${property.slug || cleanTitle.toLowerCase().replace(/\s+/g, '_')}_brochure.pdf`;

    const ownerName = (property.owner as any)?.name || (property.builder as any)?.name || 'Verified Property Owner';
    const ownerContact = (property.owner as any)?.phone || (property.owner as any)?.email || 'Available via Reality Snap';

    const lines: string[] = [
      `============================================================`,
      `REALITY SNAP -- OFFICIAL PROPERTY BROCHURE`,
      `============================================================`,
      ``,
      `TITLE: ${property.title.toUpperCase()}`,
      `PRICE: INR ${property.price.toLocaleString('en-IN')}`,
      `LISTING TYPE: ${property.listingType.toUpperCase()}`,
      `PROPERTY TYPE: ${property.propertyType.toUpperCase().replace('_', ' ')}`,
      `STATUS: ${property.status.toUpperCase().replace('_', ' ')}`,
      `LISTING TIER: ${property.listingTier.toUpperCase()}`,
      `LOCATION: ${property.address.locality}, ${property.address.city}, ${property.address.state} (${property.address.pincode || 'N/A'})`,
      ``,
      `------------------------------------------------------------`,
      `PROPERTY SPECIFICATIONS & CONFIGURATION`,
      `------------------------------------------------------------`,
      `* Bedrooms: ${property.features?.bedrooms ?? 'N/A'} | Bathrooms: ${property.features?.bathrooms ?? 'N/A'} | Balconies: ${property.features?.balconies ?? 'N/A'}`,
      `* Built-up / Super Area: ${property.features?.areaSqFt ? `${property.features.areaSqFt} sq.ft` : 'N/A'}`,
      `* Furnishing Status: ${(property.features?.furnishing || 'Unfurnished').toUpperCase().replace('_', ' ')}`,
      `* Floor / Total Floors: ${property.features?.floorNumber !== undefined ? property.features.floorNumber : 'N/A'} of ${property.features?.totalFloors !== undefined ? property.features.totalFloors : 'N/A'}`,
      `* Facing: ${(property.features?.facing || 'N/A').toUpperCase()}`,
      ``,
      `------------------------------------------------------------`,
      `PROPERTY DESCRIPTION`,
      `------------------------------------------------------------`,
      `${(property.description || '').slice(0, 500)}...`,
      ``,
      `------------------------------------------------------------`,
      `AMENITIES & HIGHLIGHTS`,
      `------------------------------------------------------------`,
      property.amenities && property.amenities.length > 0
        ? property.amenities.join(', ')
        : 'Car Parking, Power Backup, 24x7 Water Supply, Gated Security, Rainwater Harvesting',
      ``,
      `------------------------------------------------------------`,
      `LISTED BY / CONTACT INFORMATION`,
      `------------------------------------------------------------`,
      `* Name: ${ownerName}`,
      `* Contact: ${ownerContact}`,
      `* Platform Reference ID: ${property._id.toString()}`,
      ``,
      `------------------------------------------------------------`,
      `DISCLAIMER`,
      `------------------------------------------------------------`,
      `Generated dynamically via Reality Snap Platform. Details are provided by the lister and subject to physical verification.`,
    ];

    const buffer = buildPdf14Document(lines);

    return {
      buffer,
      filename,
    };
  }
}

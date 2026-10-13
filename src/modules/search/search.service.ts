import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Agent } from '../agent/agent.model';
import { SavedSearch } from './saved-search.model';
import { AppError, createSafeSearchRegExp, parsePaginationParams, buildPaginationMeta, buildDeterministicSort } from '../../utils';

export class SearchService {
  static async globalSearch(q: string, type?: string, queryParams?: Record<string, any>) {
    const regex = createSafeSearchRegExp(q.trim());
    const { page, limit, skip } = parsePaginationParams(queryParams, 10, 50);
    const results: Record<string, any> = {};
    let totalCount = 0;

    if (!type || type === 'properties') {
      const filter = {
        status: 'available',
        $or: [
          { title: regex },
          { description: regex },
          { 'address.locality': regex },
          { 'address.city': regex },
        ],
      };

      if (type === 'properties') {
        const [props, count] = await Promise.all([
          Property.find(filter)
            .select('title slug price address media propertyType listingType features')
            .populate('owner', 'name avatar customId')
            .sort(buildDeterministicSort({ createdAt: -1 }))
            .skip(skip)
            .limit(limit),
          Property.countDocuments(filter),
        ]);
        results.properties = props;
        totalCount = count;
      } else {
        results.properties = await Property.find(filter)
          .select('title slug price address media propertyType listingType features')
          .populate('owner', 'name avatar customId')
          .sort(buildDeterministicSort({ createdAt: -1 }))
          .limit(limit);
      }
    }

    if (!type || type === 'projects') {
      const filter = {
        status: { $in: ['upcoming', 'under_construction', 'ready_to_move'] },
        $or: [
          { name: regex },
          { description: regex },
          { 'address.city': regex },
          { 'address.locality': regex },
        ],
      };

      if (type === 'projects') {
        const [projs, count] = await Promise.all([
          Project.find(filter)
            .select('name slug projectType unitConfigurations address media status isFeatured')
            .populate('builder', 'name slug logo')
            .sort(buildDeterministicSort({ createdAt: -1 }))
            .skip(skip)
            .limit(limit),
          Project.countDocuments(filter),
        ]);
        results.projects = projs;
        totalCount = count;
      } else {
        results.projects = await Project.find(filter)
          .select('name slug projectType unitConfigurations address media status isFeatured')
          .populate('builder', 'name slug logo')
          .sort(buildDeterministicSort({ createdAt: -1 }))
          .limit(limit);
      }
    }

    if (!type || type === 'builders') {
      const filter = {
        $or: [{ name: regex }, { description: regex }, { city: regex }],
      };

      if (type === 'builders') {
        const [blds, count] = await Promise.all([
          Builder.find(filter)
            .select('name slug logo city rating totalProjects completedProjects ongoingProjects isVerified')
            .sort(buildDeterministicSort({ rating: -1 }))
            .skip(skip)
            .limit(limit),
          Builder.countDocuments(filter),
        ]);
        results.builders = blds;
        totalCount = count;
      } else {
        results.builders = await Builder.find(filter)
          .select('name slug logo city rating totalProjects completedProjects ongoingProjects isVerified')
          .sort(buildDeterministicSort({ rating: -1 }))
          .limit(limit);
      }
    }

    if (!type || type === 'vendors') {
      const filter = {
        $or: [{ name: regex }, { description: regex }, { city: regex }],
      };

      if (type === 'vendors') {
        const [vnds, count] = await Promise.all([
          Vendor.find(filter)
            .select('name slug logo category rating city phone email isVerified completedProjects')
            .sort(buildDeterministicSort({ rating: -1 }))
            .skip(skip)
            .limit(limit),
          Vendor.countDocuments(filter),
        ]);
        results.vendors = vnds;
        totalCount = count;
      } else {
        results.vendors = await Vendor.find(filter)
          .select('name slug logo category rating city phone email isVerified completedProjects')
          .sort(buildDeterministicSort({ rating: -1 }))
          .limit(limit);
      }
    }

    if (!type || type === 'agents') {
      const filter = {
        $or: [{ city: regex }, { operatingLocalities: regex }, { serviceAreas: regex }, { agencyName: regex }],
      };

      if (type === 'agents') {
        const [agts, count] = await Promise.all([
          Agent.find(filter)
            .populate('user', 'name email avatar')
            .select('agencyName city operatingLocalities serviceAreas rating reviewCount isVerified')
            .sort(buildDeterministicSort({ rating: -1 }))
            .skip(skip)
            .limit(limit),
          Agent.countDocuments(filter),
        ]);
        results.agents = agts;
        totalCount = count;
      } else {
        results.agents = await Agent.find(filter)
          .populate('user', 'name email avatar')
          .select('agencyName city operatingLocalities serviceAreas rating reviewCount isVerified')
          .sort(buildDeterministicSort({ rating: -1 }))
          .limit(limit);
      }
    }

    const meta = type
      ? buildPaginationMeta(page, limit, totalCount)
      : undefined;

    return { results, meta };
  }

  static async autocomplete(q: string) {
    if (!q || q.trim().length < 2) return [];

    const regex = createSafeSearchRegExp(q.trim());

    const [cities, localities, projects, builders, vendors, agents] = await Promise.all([
      Property.distinct('address.city', { 'address.city': regex, status: 'available' }),
      Property.distinct('address.locality', { 'address.locality': regex, status: 'available' }),
      Project.find({
        name: regex,
        status: { $in: ['upcoming', 'under_construction', 'ready_to_move'] },
      })
        .select('name slug address.city')
        .limit(5),
      Builder.find({
        $or: [{ name: regex }, { city: regex }],
      })
        .select('name slug logo city')
        .limit(5),
      Vendor.find({
        $or: [{ name: regex }, { city: regex }],
      })
        .select('name slug category city')
        .limit(5),
      Agent.find({
        $or: [{ agencyName: regex }, { city: regex }, { operatingLocalities: regex }, { serviceAreas: regex }],
      })
        .populate('user', 'name avatar')
        .select('agencyName city rating')
        .limit(5),
    ]);

    return [
      ...cities.slice(0, 5).map((c) => ({ type: 'city', value: c })),
      ...localities.slice(0, 5).map((l) => ({ type: 'locality', value: l })),
      ...projects.map((p: any) => ({
        type: 'project',
        value: p.name,
        slug: p.slug,
        city: p.address?.city,
      })),
      ...builders.map((b: any) => ({
        type: 'builder',
        value: b.name,
        slug: b.slug,
        city: b.city,
      })),
      ...vendors.map((v: any) => ({
        type: 'vendor',
        value: v.name,
        slug: v.slug,
        category: v.category,
        city: v.city,
      })),
      ...agents.map((a: any) => ({
        type: 'agent',
        value: a.agencyName || a.user?.name || 'Real Estate Agent',
        id: a._id.toString(),
        city: a.city,
      })),
    ];
  }


  static async getNearbyPlaces(lat: number, lng: number, radius: number = 5000) {
    try {
      // Use Overpass API to get nearby hospitals, schools, malls, and stations
      const overpassQuery = `
        [out:json];
        (
          node["amenity"~"hospital|school|college|clinic"](around:${radius},${lat},${lng});
          node["shop"~"mall|supermarket"](around:${radius},${lat},${lng});
          node["railway"~"station"](around:${radius},${lat},${lng});
          node["public_transport"~"station"](around:${radius},${lat},${lng});
        );
        out 15;
      `;
      
      const response = await fetch(`https://overpass-api.de/api/interpreter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
          'User-Agent': 'RealitySnapApp/1.0'
        },
        body: `data=${encodeURIComponent(overpassQuery)}`
      });
      
      if (!response.ok) {
        console.warn('Failed to fetch nearby places from Overpass API');
        return [];
      }
      
      const data = await response.json() as any;
      
      if (!data.elements) return [];

      return data.elements
        .filter((el: any) => el.tags?.name)
        .map((el: any) => ({
          name: el.tags.name,
          lat: el.lat,
          lng: el.lon,
          type: el.tags.amenity || el.tags.shop || el.tags.railway || el.tags.public_transport || 'place'
        }));
    } catch (error) {
      console.error('Overpass API Error:', error);
      return [];
    }
  }

  static async getFrequentSearches() {
    const [trendingLocalities, popularProjects, topBuilders] = await Promise.all([
      Property.aggregate([
        { $match: { status: 'available' } },
        {
          $group: {
            _id: { locality: '$address.locality', city: '$address.city' },
            count: { $sum: 1 },
            avgPrice: { $avg: '$price' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            locality: '$_id.locality',
            city: '$_id.city',
            count: 1,
            avgPrice: { $round: ['$avgPrice', 0] },
          },
        },
      ]),
      Project.find({ status: { $in: ['upcoming', 'under_construction', 'ready_to_move'] } })
        .select('name slug address.city address.locality projectType unitConfigurations isFeatured status')
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(5),
      Builder.find({ isVerified: true })
        .select('name slug logo city rating totalProjects')
        .sort({ rating: -1, totalProjects: -1 })
        .limit(5),
    ]);

    const popularCategories = [
      { label: 'Apartments in Hyderabad', query: 'Apartment', type: 'propertyType' },
      { label: 'Luxury Villas', query: 'Villa', type: 'propertyType' },
      { label: 'Independent Builder Floors', query: 'Builder Floor', type: 'propertyType' },
      { label: 'Residential Plots & Lands', query: 'Plot', type: 'propertyType' },
      { label: 'Commercial Spaces & Offices', query: 'Commercial', type: 'propertyType' },
      { label: 'Gated Community Projects', query: 'Gated Community', type: 'project' },
    ];

    return {
      trendingLocalities,
      popularProjects,
      topBuilders,
      popularCategories,
    };
  }

  static async compareProperties(propertyIds: string[]) {
    if (!Array.isArray(propertyIds) || propertyIds.length < 2 || propertyIds.length > 4) {
      throw new AppError('Minimum 2 and maximum 4 valid properties required for comparison', 400);
    }

    const properties = await Property.find({ _id: { $in: propertyIds } })
      .populate('owner', 'name avatar email phone customId')
      .populate('builder', 'name slug logo')
      .populate('project', 'name slug');

    if (properties.length < 2) {
      throw new AppError('Minimum 2 valid properties required for comparison', 400);
    }

    return properties;
  }

  static async getSavedSearches(userId: string) {
    return SavedSearch.find({ user: userId }).sort({ createdAt: -1 });
  }

  static async createSavedSearch(userId: string, data: any) {
    return SavedSearch.create({ ...data, user: userId });
  }

  static async updateSavedSearch(userId: string, id: string, data: any) {
    const search = await SavedSearch.findOneAndUpdate({ _id: id, user: userId }, data, { new: true });
    if (!search) throw new AppError('Saved search not found', 404);
    return search;
  }

  static async deleteSavedSearch(userId: string, id: string) {
    const search = await SavedSearch.findOneAndDelete({ _id: id, user: userId });
    if (!search) throw new AppError('Saved search not found', 404);
    return true;
  }
}


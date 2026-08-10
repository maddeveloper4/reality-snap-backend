import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { SavedSearch } from './saved-search.model';
import { AppError } from '../../utils';

export class SearchService {
  static async globalSearch(q: string, type?: string) {
    const regex = new RegExp(q, 'i');
    const results: Record<string, any> = {};

    if (!type || type === 'properties') {
      results.properties = await Property.find({
        status: 'active',
        $or: [{ title: regex }, { description: regex }, { 'address.locality': regex }, { 'address.city': regex }],
      })
        .select('title price size address images propertyType listingType')
        .limit(10);
    }

    if (!type || type === 'projects') {
      results.projects = await Project.find({
        approvalStatus: 'approved',
        $or: [{ name: regex }, { description: regex }, { 'address.city': regex }],
      })
        .select('name priceRange address images status')
        .limit(10);
    }

    if (!type || type === 'builders') {
      results.builders = await Builder.find({
        status: 'active',
        $or: [{ companyName: regex }, { description: regex }],
      })
        .select('companyName logo operationalCities rating')
        .limit(10);
    }

    if (!type || type === 'vendors') {
      results.vendors = await Vendor.find({
        status: 'active',
        $or: [{ companyName: regex }, { description: regex }],
      })
        .select('companyName logo category rating address')
        .limit(10);
    }

    return results;
  }

  static async autocomplete(q: string) {
    if (!q || q.length < 2) return [];

    const regex = new RegExp(q, 'i');

    const [cities, localities, projects] = await Promise.all([
      Property.distinct('address.city', { 'address.city': regex, status: 'active' }),
      Property.distinct('address.locality', { 'address.locality': regex, status: 'active' }),
      Project.find({ name: regex, approvalStatus: 'approved' }).select('name address.city').limit(5),
    ]);

    return [
      ...cities.slice(0, 5).map((c) => ({ type: 'city', value: c })),
      ...localities.slice(0, 5).map((l) => ({ type: 'locality', value: l })),
      ...projects.map((p: any) => ({ type: 'project', value: p.name, city: p.address?.city })),
    ];
  }

  static async compareProperties(propertyIds: string[]) {
    const properties = await Property.find({ _id: { $in: propertyIds } }).populate('owner', 'name avatar');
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

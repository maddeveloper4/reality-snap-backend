import { TestMongoContainer } from '../helpers/mongoContainer';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import mongoose from 'mongoose';

describe('Integration: Project & Builder Model with Real MongoDB Container', () => {
  let builderId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const builder = await Builder.create({
      name: 'Prestige Group',
      slug: 'prestige-group',
      city: 'Hyderabad',
      totalProjects: 10,
      completedProjects: 8,
      ongoingProjects: 2,
      rating: 4.8,
      isVerified: true,
    });
    builderId = builder._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create and retrieve a project with nested configurations, floor plans, and milestones', async () => {
    const project = await Project.create({
      name: 'Prestige High Fields',
      slug: 'prestige-high-fields',
      builder: builderId,
      description: 'Ultra-luxurious residential project in Financial District.',
      projectType: 'residential',
      status: 'under_construction',
      reraNumber: 'P02400001234',
      reraDetails: {
        reraNumber: 'P02400001234',
        reraState: 'Telangana',
        reraApproved: true,
      },
      totalUnits: 500,
      availableUnits: 120,
      priceRange: { min: 9500000, max: 25000000 },
      address: {
        locality: 'Financial District',
        city: 'Hyderabad',
        state: 'Telangana',
      },
      amenities: ['Clubhouse', 'Olympic Pool', 'Tennis Court'],
      unitConfigurations: [
        {
          name: '2BHK Luxury',
          minAreaSqFt: 1250,
          maxAreaSqFt: 1400,
          minPrice: 9500000,
          maxPrice: 11000000,
          bedrooms: 2,
          bathrooms: 2,
          availableUnits: 50,
        },
        {
          name: '3BHK Grand',
          minAreaSqFt: 1800,
          maxAreaSqFt: 2200,
          minPrice: 16000000,
          maxPrice: 21000000,
          bedrooms: 3,
          bathrooms: 3,
          availableUnits: 70,
        },
      ],
      floorPlans: [
        {
          configurationName: '2BHK Type A',
          carpetAreaSqFt: 980,
          superBuiltUpAreaSqFt: 1350,
          bedrooms: 2,
          bathrooms: 2,
          floorPlanImage: 'https://images.example.com/fp-2bhk.png',
        },
      ],
      milestones: [
        {
          title: 'Foundation & Basements',
          description: 'Structure basements 1, 2 and 3 completed.',
          targetDate: new Date('2025-12-31'),
          status: 'completed',
          completionPercentage: 100,
        },
        {
          title: 'Tower 1 to 15 Slabs',
          targetDate: new Date('2026-06-30'),
          status: 'in_progress',
          completionPercentage: 60,
        },
      ],
    });

    expect(project._id).toBeDefined();
    expect(project.builder.toString()).toBe(builderId.toString());
    expect(project.unitConfigurations.length).toBe(2);
    expect(project.floorPlans.length).toBe(1);
    expect(project.milestones.length).toBe(2);
    expect(project.milestones[0].status).toBe('completed');
  });

  it('should support geospatial indexing on project parcelPolygon and location point', async () => {
    const project = await Project.create({
      name: 'Prestige Tech Cloud',
      slug: 'prestige-tech-cloud',
      builder: builderId,
      description: 'Commercial tech hub master plan.',
      projectType: 'commercial',
      status: 'upcoming',
      address: {
        locality: 'Gachibowli',
        city: 'Hyderabad',
        state: 'Telangana',
      },
      location: {
        type: 'Point',
        coordinates: [78.3650, 17.4420],
      },
      parcelPolygon: {
        type: 'Polygon',
        coordinates: [
          [
            [78.360, 17.440],
            [78.370, 17.440],
            [78.370, 17.450],
            [78.360, 17.450],
            [78.360, 17.440],
          ],
        ],
      },
      parcelAreaSqFt: 50000,
    });

    await Project.syncIndexes();

    const queried = await Project.findById(project._id).populate('builder', 'name rating');
    expect(queried?.parcelPolygon?.type).toBe('Polygon');
    expect((queried?.builder as any).name).toBe('Prestige Group');
  });
});

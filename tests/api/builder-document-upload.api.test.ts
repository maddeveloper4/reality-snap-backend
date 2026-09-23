import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Builder Document Upload & Project Attachment Supertest', () => {
  let builderToken: string;
  let builderId: string;
  let projectId: string;
  let uploadedDocUrl: string;
  let attachedDocId: string;

  const validPdfBuf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');

  beforeAll(async () => {
    await TestMongoContainer.connect();
    const timestamp = Date.now();

    // 1. Register Builder user
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Builder Document Tester',
      email: `builder.doc.${timestamp}@example.com`,
      password: 'Password123!',
      role: 'builder',
    });
    builderToken = regRes.body.data.accessToken;

    // 2. Create Builder Profile
    const profRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Apex Builder Group',
        city: 'Hyderabad',
        description: 'Elite real estate builder in Hyderabad',
      });
    builderId = profRes.body.data._id || profRes.body.data.id;

    // 3. Create a Project
    const projRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Apex Skyline Towers',
        builder: builderId,
        description: 'Luxury residential development in Gachibowli',
        projectType: 'residential',
        status: 'under_construction',
        address: {
          locality: 'Gachibowli',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        priceRange: {
          min: 8000000,
          max: 15000000,
        },
      });
    projectId = projRes.body.data._id || projRes.body.data.id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/uploads/documents - Flexible Field Name Support', () => {
    it('should upload document with field name "documents" and return both data array and urls array', async () => {
      const res = await request(app)
        .post('/api/v1/uploads/documents')
        .set('Authorization', `Bearer ${builderToken}`)
        .attach('documents', validPdfBuf, { filename: 'project-brochure.pdf', contentType: 'application/pdf' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data[0].url).toBeDefined();
      expect(Array.isArray(res.body.urls)).toBe(true);
      expect(res.body.urls[0]).toBe(res.body.data[0].url);
      expect(res.body.url).toBe(res.body.data[0].url);

      uploadedDocUrl = res.body.data[0].url;
    });

    it('should upload document with field name "document" without "Unexpected field" error', async () => {
      const res = await request(app)
        .post('/api/v1/uploads/documents')
        .set('Authorization', `Bearer ${builderToken}`)
        .attach('document', validPdfBuf, { filename: 'master-plan.pdf', contentType: 'application/pdf' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.urls).toBeDefined();
      expect(res.body.urls[0]).toBeDefined();
    });

    it('should upload document with field name "file" without "Unexpected field" error', async () => {
      const res = await request(app)
        .post('/api/v1/uploads/documents')
        .set('Authorization', `Bearer ${builderToken}`)
        .attach('file', validPdfBuf, { filename: 'rera-approval.pdf', contentType: 'application/pdf' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.urls).toBeDefined();
      expect(res.body.urls[0]).toBeDefined();
    });

    it('should upload document with field name "files" without "Unexpected field" error', async () => {
      const res = await request(app)
        .post('/api/v1/uploads/documents')
        .set('Authorization', `Bearer ${builderToken}`)
        .attach('files', validPdfBuf, { filename: 'environmental-clearance.pdf', contentType: 'application/pdf' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.urls).toBeDefined();
      expect(res.body.urls[0]).toBeDefined();
    });
  });

  describe('POST /api/v1/uploads/brochures - Flexible Field Name Support', () => {
    it('should upload brochure with field name "brochure"', async () => {
      const res = await request(app)
        .post('/api/v1/uploads/brochures')
        .set('Authorization', `Bearer ${builderToken}`)
        .attach('brochure', validPdfBuf, { filename: 'brochure.pdf', contentType: 'application/pdf' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.urls).toBeDefined();
    });

    it('should upload brochure with field name "file"', async () => {
      const res = await request(app)
        .post('/api/v1/uploads/brochures')
        .set('Authorization', `Bearer ${builderToken}`)
        .attach('file', validPdfBuf, { filename: 'brochure-file.pdf', contentType: 'application/pdf' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.urls).toBeDefined();
    });
  });

  describe('Project Documents Sub-resource Operations', () => {
    it('POST /api/v1/projects/:id/documents - should attach uploaded document to project', async () => {
      const res = await request(app)
        .post(`/api/v1/projects/${projectId}/documents`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          name: 'Apex Skyline Official Brochure',
          category: 'brochure',
          url: uploadedDocUrl,
          fileType: 'pdf',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Apex Skyline Official Brochure');
      expect(res.body.data.category).toBe('brochure');
      expect(res.body.data.url).toBe(uploadedDocUrl);
      expect(res.body.data._id).toBeDefined();

      attachedDocId = res.body.data._id;
    });

    it('GET /api/v1/projects/:id - should include attached documents in project details', async () => {
      const res = await request(app).get(`/api/v1/projects/${projectId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.documents)).toBe(true);
      const found = res.body.data.documents.find((d: any) => d._id === attachedDocId);
      expect(found).toBeDefined();
      expect(found.name).toBe('Apex Skyline Official Brochure');
    });

    it('DELETE /api/v1/projects/:id/documents/:docId - should remove document from project', async () => {
      const res = await request(app)
        .delete(`/api/v1/projects/${projectId}/documents/${attachedDocId}`)
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify deletion from project
      const verifyRes = await request(app).get(`/api/v1/projects/${projectId}`);
      const found = verifyRes.body.data.documents.find((d: any) => d._id === attachedDocId);
      expect(found).toBeUndefined();
    });
  });
});

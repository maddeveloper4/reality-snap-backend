import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

// Helper to create valid mock PNG buffer
function createMockPngBuffer(width: number, height: number, customMetadata?: string): Buffer {
  const meta = customMetadata ? Buffer.from(customMetadata) : Buffer.alloc(0);
  const buf = Buffer.alloc(24 + meta.length);
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  buf.writeUInt32BE(13, 8);
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  if (meta.length > 0) {
    buf.set(meta, 24);
  }
  return buf;
}

describe('API: Upload Module Endpoints Supertest', () => {
  let authToken: string;
  let uploadedKey: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Upload Test User',
      email: 'upload.test@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    authToken = regRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/uploads/property-images - should reject unauthenticated requests', async () => {
    const res = await request(app).post('/api/v1/uploads/property-images');
    expect(res.status).toBe(401);
  });

  it('POST /api/v1/uploads/property-images - should reject low-resolution (<1080p) image', async () => {
    const lowResBuf = createMockPngBuffer(640, 480);

    const res = await request(app)
      .post('/api/v1/uploads/property-images')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('images', lowResBuf, { filename: 'small-photo.png', contentType: 'image/png' });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('below the minimum required standard');
  });

  it('POST /api/v1/uploads/property-images - should reject watermarked competitor photo', async () => {
    const watermarkedBuf = createMockPngBuffer(1920, 1080, 'Copyright 99acres watermark photo');

    const res = await request(app)
      .post('/api/v1/uploads/property-images')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('images', watermarkedBuf, { filename: 'watermarked.png', contentType: 'image/png' });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('watermark');
  });

  it('POST /api/v1/uploads/property-images - should accept high-resolution clean 1080p photo', async () => {
    const valid1080p = createMockPngBuffer(1920, 1080);

    const res = await request(app)
      .post('/api/v1/uploads/property-images')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('images', valid1080p, { filename: 'luxury-hall-1080p.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0].dimensions.width).toBe(1920);
    expect(res.body.data[0].dimensions.height).toBe(1080);
    expect(res.body.data[0].sha256).toBeDefined();

    uploadedKey = res.body.data[0].key;
  });

  it('POST /api/v1/uploads/profile-image - should accept avatar satisfying 300px bar', async () => {
    const avatarBuf = createMockPngBuffer(400, 400);

    const res = await request(app)
      .post('/api/v1/uploads/profile-image')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('image', avatarBuf, { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.data[0].dimensions.width).toBe(400);
    expect(res.body.data[0].aspectRatio).toBe('1:1');
  });

  it('POST /api/v1/uploads/presigned-url - should generate direct upload presigned URL', async () => {
    const res = await request(app)
      .post('/api/v1/uploads/presigned-url')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        filename: 'drone-aerial-walkthrough.mp4',
        contentType: 'video/mp4',
        targetFolder: 'property-videos',
        fileSize: 52428800,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.uploadUrl).toBeDefined();
    expect(res.body.data.key).toContain('property-videos');
  });

  it('POST /api/v1/uploads/document-secure - should upload legal PDF and verify SHA-256', async () => {
    const pdfBuf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');

    const res = await request(app)
      .post('/api/v1/uploads/document-secure')
      .set('Authorization', `Bearer ${authToken}`)
      .field('category', 'rera_certificate')
      .field('documentType', 'RERA Registration Certificate')
      .field('notes', 'Verified official certificate')
      .attach('document', pdfBuf, { filename: 'rera_cert.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.category).toBe('rera_certificate');
    expect(res.body.data.sha256Checksum).toBeDefined();
    expect(res.body.data.verifiedIntegrity).toBe(true);
  });

  it('DELETE /api/v1/uploads/:key - should reject path traversal deletion', async () => {
    const res = await request(app)
      .delete('/api/v1/uploads/..%2F..%2Fsecret')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(400);
  });

  it('DELETE /api/v1/uploads/:key - should successfully delete uploaded asset', async () => {
    if (uploadedKey) {
      const res = await request(app)
        .delete(`/api/v1/uploads/${uploadedKey}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('deleted successfully');
    }
  });
});

import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

// Helper to create valid PNG binary header
function createMockPngBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(24);
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  buf.writeUInt32BE(13, 8);
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

// Helper to create valid JPEG binary header
function createMockJpegBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(15);
  buf.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08], 0);
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  buf.set([0x03, 0x01, 0x22, 0x00], 11);
  return buf;
}

describe('API: Upload Quality Gate Endpoints', () => {
  let token: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Uploader User',
      email: 'uploader@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    token = regRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/upload/property-images (Min 1080p Quality Gate)', () => {
    it('should reject low-resolution photo (640x480) with 400 and descriptive quality error', async () => {
      const lowResJpeg = createMockJpegBuffer(640, 480);

      const res = await request(app)
        .post('/api/v1/upload/property-images')
        .set('Authorization', `Bearer ${token}`)
        .attach('images', lowResJpeg, 'low-res-bedroom.jpg');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('below the minimum required standard of 1080px');
    });

    it('should accept high-resolution 1080p photo (1920x1080) and return enriched dimension metadata', async () => {
      const highResJpeg = createMockJpegBuffer(1920, 1080);

      const res = await request(app)
        .post('/api/v1/upload/property-images')
        .set('Authorization', `Bearer ${token}`)
        .attach('images', highResJpeg, 'high-res-living-room.jpg');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data[0].dimensions).toEqual({ width: 1920, height: 1080 });
      expect(res.body.data[0].aspectRatio).toBe('16:9');
      expect(res.body.data[0].qualityScore).toBeGreaterThanOrEqual(80);
    });

    it('should accept high-resolution PNG (2048x1536) and return 4:3 aspect ratio', async () => {
      const highResPng = createMockPngBuffer(2048, 1536);

      const res = await request(app)
        .post('/api/v1/upload/property-images')
        .set('Authorization', `Bearer ${token}`)
        .attach('images', highResPng, 'villa-exterior.png');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data[0].dimensions).toEqual({ width: 2048, height: 1536 });
      expect(res.body.data[0].aspectRatio).toBe('4:3');
    });
  });

  describe('POST /api/v1/upload/profile-image (Min 300px Avatar Quality Gate)', () => {
    it('should reject avatar under 300px (150x150)', async () => {
      const tinyAvatar = createMockPngBuffer(150, 150);

      const res = await request(app)
        .post('/api/v1/upload/profile-image')
        .set('Authorization', `Bearer ${token}`)
        .attach('image', tinyAvatar, 'tiny-avatar.png');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('below the minimum required standard of 300px');
    });

    it('should accept avatar >= 300px (500x500)', async () => {
      const validAvatar = createMockPngBuffer(500, 500);

      const res = await request(app)
        .post('/api/v1/upload/profile-image')
        .set('Authorization', `Bearer ${token}`)
        .attach('image', validAvatar, 'valid-avatar.png');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data[0].dimensions).toEqual({ width: 500, height: 500 });
      expect(res.body.data[0].aspectRatio).toBe('1:1');
    });
  });
});

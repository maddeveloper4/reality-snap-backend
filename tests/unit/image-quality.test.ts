import {
  extractImageDimensions,
  calculateQualityScore,
  formatAspectRatio,
  validateImageQuality,
} from '../../src/utils/image-quality.util';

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

// Helper to create valid WebP VP8X binary header
function createMockWebpBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8X', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  buf.set([0x00, 0x00, 0x00, 0x00], 20);
  const w = width - 1;
  buf[24] = w & 0xff;
  buf[25] = (w >> 8) & 0xff;
  buf[26] = (w >> 16) & 0xff;
  const h = height - 1;
  buf[27] = h & 0xff;
  buf[28] = (h >> 8) & 0xff;
  buf[29] = (h >> 16) & 0xff;
  return buf;
}

describe('Unit: Image Quality Inspection Utility', () => {
  describe('Dimension Extraction', () => {
    it('should accurately extract dimensions from PNG buffer', () => {
      const png = createMockPngBuffer(1920, 1080);
      const dims = extractImageDimensions(png);
      expect(dims).toEqual({ width: 1920, height: 1080, format: 'png' });
    });

    it('should accurately extract dimensions from JPEG buffer', () => {
      const jpeg = createMockJpegBuffer(2560, 1440);
      const dims = extractImageDimensions(jpeg);
      expect(dims).toEqual({ width: 2560, height: 1440, format: 'jpeg' });
    });

    it('should accurately extract dimensions from WebP buffer', () => {
      const webp = createMockWebpBuffer(1280, 720);
      const dims = extractImageDimensions(webp);
      expect(dims).toEqual({ width: 1280, height: 720, format: 'webp' });
    });

    it('should return null for corrupted or invalid buffers', () => {
      expect(extractImageDimensions(Buffer.from('not an image'))).toBeNull();
      expect(extractImageDimensions(Buffer.alloc(0))).toBeNull();
    });
  });

  describe('Aspect Ratio Formatting', () => {
    it('should recognize 16:9 widescreen ratio', () => {
      expect(formatAspectRatio(1920, 1080)).toBe('16:9');
      expect(formatAspectRatio(3840, 2160)).toBe('16:9');
    });

    it('should recognize 4:3 standard ratio', () => {
      expect(formatAspectRatio(1600, 1200)).toBe('4:3');
    });

    it('should recognize 1:1 square ratio', () => {
      expect(formatAspectRatio(800, 800)).toBe('1:1');
    });
  });

  describe('Quality Score Calculation', () => {
    it('should assign high quality score for 4K / Full HD images', () => {
      const score1080p = calculateQualityScore(1920, 1080);
      const score4K = calculateQualityScore(3840, 2160);
      expect(score1080p).toBeGreaterThanOrEqual(80);
      expect(score4K).toBeGreaterThanOrEqual(90);
    });

    it('should assign lower quality score for low-res images', () => {
      const lowResScore = calculateQualityScore(400, 300);
      expect(lowResScore).toBeLessThan(50);
    });
  });

  describe('Quality Gate Validation Rules', () => {
    it('should approve high-resolution 1080p listing photo', () => {
      const buffer = createMockJpegBuffer(1920, 1080);
      const result = validateImageQuality(buffer, { requireHighRes: true, minDimension: 1080 });
      expect(result.isValid).toBe(true);
      expect(result.width).toBe(1920);
      expect(result.height).toBe(1080);
      expect(result.aspectRatio).toBe('16:9');
      expect(result.qualityScore).toBeGreaterThanOrEqual(80);
      expect(result.reason).toBeUndefined();
    });

    it('should reject low-resolution photo (< 1080px) for property listings', () => {
      const buffer = createMockJpegBuffer(640, 480);
      const result = validateImageQuality(buffer, { requireHighRes: true, minDimension: 1080 });
      expect(result.isValid).toBe(false);
      expect(result.reason).toContain('below the minimum required standard of 1080px');
    });

    it('should approve avatar with 400x400 dimension when minDimension is 300', () => {
      const buffer = createMockPngBuffer(400, 400);
      const result = validateImageQuality(buffer, { minDimension: 300 });
      expect(result.isValid).toBe(true);
      expect(result.aspectRatio).toBe('1:1');
    });

    it('should reject distorted image with extreme aspect ratio', () => {
      const buffer = createMockJpegBuffer(4000, 500); // 8:1 ratio
      const result = validateImageQuality(buffer, { maxAspectRatio: 3.5 });
      expect(result.isValid).toBe(false);
      expect(result.reason).toContain('abnormal aspect ratio');
    });
  });
});

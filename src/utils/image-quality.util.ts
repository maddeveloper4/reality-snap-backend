/**
 * Image Quality, Dimension Inspection & Watermark Detection Utility
 * Provides fast binary buffer parsing to extract dimensions and detect watermarks
 * from JPEG, PNG, and WebP images without heavyweight native binary dependencies.
 */

export interface ImageDimensions {
  width: number;
  height: number;
  format: 'jpeg' | 'png' | 'webp';
}

export interface ImageQualityOptions {
  minWidth?: number;
  minHeight?: number;
  minDimension?: number; // Minimum of either width or height
  maxAspectRatio?: number; // e.g., 3.0 (rejects overly narrow panoramic strips)
  minAspectRatio?: number; // e.g., 0.33
  requireHighRes?: boolean; // If true, requires at least 1080p (>= 1080px in width or height)
  rejectWatermarks?: boolean; // If true, rejects images with detected competitor/stock watermarks
}

export interface ImageQualityResult {
  isValid: boolean;
  width: number;
  height: number;
  aspectRatio: string;
  qualityScore: number; // 0 to 100
  format: 'jpeg' | 'png' | 'webp';
  isWatermarked?: boolean;
  detectedOverlay?: string;
  reason?: string;
}

export interface WatermarkDetectionResult {
  hasWatermark: boolean;
  confidence: number;
  detectedOverlay?: string;
}

const WATERMARK_SIGNATURES = [
  '99acres',
  'magicbricks',
  'housing.com',
  'nobroker',
  'shutterstock',
  'gettyimages',
  'istockphoto',
  'dreamstime',
  'watermark',
  'sample image',
  'preview only',
  'draft copy',
  'confidential',
  'do not copy',
];

/**
 * Detects common competitor, stock agency, or textual watermarks embedded in image buffers/metadata.
 */
export function detectWatermarkOrOverlay(buffer: Buffer): WatermarkDetectionResult {
  if (!buffer || buffer.length < 8) {
    return { hasWatermark: false, confidence: 0 };
  }

  // Scan ascii and utf-8 string chunks within the first 64KB and last 64KB (typical header/footer EXIF/XMP/tEXt chunks)
  const headerSlice = buffer.slice(0, Math.min(buffer.length, 65536)).toString('latin1').toLowerCase();
  const footerSlice = buffer.slice(Math.max(0, buffer.length - 65536)).toString('latin1').toLowerCase();

  const combinedText = `${headerSlice} ${footerSlice}`;

  for (const sig of WATERMARK_SIGNATURES) {
    if (combinedText.includes(sig)) {
      return {
        hasWatermark: true,
        confidence: 95,
        detectedOverlay: sig,
      };
    }
  }

  return {
    hasWatermark: false,
    confidence: 0,
  };
}

/**
 * Extracts dimensions from a PNG buffer.
 * IHDR chunk starts at byte 8, width at 16 (4 bytes BE), height at 20 (4 bytes BE).
 */
function parsePngDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 24) return null;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  if (!isPng) return null;

  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);

  if (width === 0 || height === 0) return null;
  return { width, height, format: 'png' };
}

/**
 * Extracts dimensions from a JPEG buffer.
 * Iterates through JPEG markers to locate the Start Of Frame (SOF) marker.
 */
function parseJpegDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;

  let offset = 2;
  const SOF_MARKERS = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
    0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
  ]);

  while (offset < buffer.length - 8) {
    if (buffer[offset] !== 0xff) {
      offset++;
      continue;
    }

    const marker = buffer[offset + 1];

    // End of image or restart marker
    if (marker === 0xd9 || marker === 0xda) break;

    // Standalone markers without length
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }

    if (offset + 3 >= buffer.length) break;
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2) break;

    if (SOF_MARKERS.has(marker)) {
      if (offset + 8 >= buffer.length) break;
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      if (width > 0 && height > 0) {
        return { width, height, format: 'jpeg' };
      }
    }

    offset += 2 + length;
  }

  return null;
}

/**
 * Extracts dimensions from a WebP buffer.
 * Supports VP8 (simple lossy), VP8L (lossless), and VP8X (extended).
 */
function parseWebpDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 30) return null;

  const isRiff = buffer.slice(0, 4).toString('ascii') === 'RIFF';
  const isWebp = buffer.slice(8, 12).toString('ascii') === 'WEBP';
  if (!isRiff || !isWebp) return null;

  const chunkType = buffer.slice(12, 16).toString('ascii');

  // VP8 Lossy
  if (chunkType === 'VP8 ') {
    if (buffer.length < 30) return null;
    const width = buffer.readUInt16LE(26) & 0x3fff;
    const height = buffer.readUInt16LE(28) & 0x3fff;
    if (width > 0 && height > 0) return { width, height, format: 'webp' };
  }

  // VP8L Lossless
  if (chunkType === 'VP8L') {
    if (buffer.length < 25) return null;
    if (buffer[20] !== 0x2f) return null; // 1-byte signature
    const b1 = buffer[21];
    const b2 = buffer[22];
    const b3 = buffer[23];
    const b4 = buffer[24];

    const width = 1 + ((b1 | ((b2 & 0x3f) << 8)));
    const height = 1 + ((((b2 >> 6) | (b3 << 2) | ((b4 & 0x0f) << 10))));
    if (width > 0 && height > 0) return { width, height, format: 'webp' };
  }

  // VP8X Extended
  if (chunkType === 'VP8X') {
    if (buffer.length < 30) return null;
    const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
    const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
    if (width > 0 && height > 0) return { width, height, format: 'webp' };
  }

  return null;
}

/**
 * Parses image dimensions from a buffer for JPEG, PNG, or WebP.
 */
export function extractImageDimensions(buffer: Buffer): ImageDimensions | null {
  if (!buffer || buffer.length < 8) return null;

  // Check PNG
  const png = parsePngDimensions(buffer);
  if (png) return png;

  // Check JPEG
  const jpeg = parseJpegDimensions(buffer);
  if (jpeg) return jpeg;

  // Check WebP
  const webp = parseWebpDimensions(buffer);
  if (webp) return webp;

  return null;
}

/**
 * Calculates a quality score (0 - 100) based on resolution, pixel count, and standard aspect ratio.
 */
export function calculateQualityScore(
  width: number,
  height: number,
  sizeBytes?: number,
  hasWatermark?: boolean
): number {
  let score = 50;

  const totalPixels = width * height;
  const maxDim = Math.max(width, height);
  const minDim = Math.min(width, height);

  // Resolution score (up to 40 pts)
  if (maxDim >= 3840) score += 40; // 4K
  else if (maxDim >= 2560) score += 35; // 1440p / 2K
  else if (maxDim >= 1920) score += 30; // 1080p Full HD
  else if (maxDim >= 1280) score += 20; // 720p HD
  else if (maxDim >= 800) score += 10;
  else score -= 20; // Low res penalty

  // Min dimension check
  if (minDim < 600) score -= 15;

  // Aspect ratio consistency (up to 10 pts)
  const ratio = width / height;
  const commonRatios = [16 / 9, 4 / 3, 3 / 2, 1.0, 3 / 4, 9 / 16];
  const matchesCommon = commonRatios.some((r) => Math.abs(r - ratio) < 0.08);
  if (matchesCommon) score += 10;

  // File size / compression efficiency
  if (sizeBytes && totalPixels > 0) {
    const bytesPerPixel = sizeBytes / totalPixels;
    if (bytesPerPixel < 0.03) score -= 10; // Heavily compressed / artifacted
  }

  // Watermark quality penalty
  if (hasWatermark) {
    score -= 25;
  }

  return Math.max(10, Math.min(100, Math.round(score)));
}

/**
 * Formats aspect ratio into simplified string representation e.g. "16:9", "4:3", "1:1".
 */
export function formatAspectRatio(width: number, height: number): string {
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(ratio - 4 / 3) < 0.05) return '4:3';
  if (Math.abs(ratio - 3 / 2) < 0.05) return '3:2';
  if (Math.abs(ratio - 1.0) < 0.05) return '1:1';
  if (Math.abs(ratio - 9 / 16) < 0.05) return '9:16';
  if (Math.abs(ratio - 3 / 4) < 0.05) return '3:4';

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(Math.round(width / 10), Math.round(height / 10));
  if (divisor > 0) {
    const rW = Math.round(width / 10 / divisor);
    const rH = Math.round(height / 10 / divisor);
    if (rW < 50 && rH < 50) return `${rW}:${rH}`;
  }

  return `${ratio.toFixed(2)}:1`;
}

/**
 * Validates whether an image buffer satisfies the platform quality and watermark requirements.
 */
export function validateImageQuality(
  buffer: Buffer,
  options: ImageQualityOptions = {}
): ImageQualityResult {
  const dimensions = extractImageDimensions(buffer);

  if (!dimensions) {
    return {
      isValid: false,
      width: 0,
      height: 0,
      aspectRatio: 'unknown',
      qualityScore: 0,
      format: 'jpeg',
      reason: 'Failed to extract valid image dimensions. The image file may be corrupted or in an unsupported format.',
    };
  }

  const { width, height, format } = dimensions;
  const watermark = detectWatermarkOrOverlay(buffer);

  // Check Watermark Rejection Rule
  if (options.rejectWatermarks && watermark.hasWatermark) {
    return {
      isValid: false,
      width,
      height,
      aspectRatio: formatAspectRatio(width, height),
      qualityScore: 20,
      format,
      isWatermarked: true,
      detectedOverlay: watermark.detectedOverlay,
      reason: `Image contains competitor or stock watermark overlay ('${watermark.detectedOverlay}'). Please upload clean, unwatermarked listing photos.`,
    };
  }

  const aspectRatio = formatAspectRatio(width, height);
  const qualityScore = calculateQualityScore(width, height, buffer.length, watermark.hasWatermark);
  const ratio = width / height;

  const minDim = options.minDimension || (options.requireHighRes ? 1080 : 600);
  const minW = options.minWidth || minDim;
  const minH = options.minHeight || (options.requireHighRes ? 720 : 400);

  // Check 1: Minimum dimension threshold (width >= minW or max(width, height) >= minDim)
  if (Math.max(width, height) < minDim) {
    return {
      isValid: false,
      width,
      height,
      aspectRatio,
      qualityScore,
      format,
      isWatermarked: watermark.hasWatermark,
      detectedOverlay: watermark.detectedOverlay,
      reason: `Image resolution (${width}x${height}px) is below the minimum required standard of ${minDim}px. Please upload high-resolution photos.`,
    };
  }

  if (options.minWidth && width < options.minWidth) {
    return {
      isValid: false,
      width,
      height,
      aspectRatio,
      qualityScore,
      format,
      isWatermarked: watermark.hasWatermark,
      detectedOverlay: watermark.detectedOverlay,
      reason: `Image width (${width}px) is below the required minimum of ${options.minWidth}px.`,
    };
  }

  if (options.minHeight && height < options.minHeight) {
    return {
      isValid: false,
      width,
      height,
      aspectRatio,
      qualityScore,
      format,
      isWatermarked: watermark.hasWatermark,
      detectedOverlay: watermark.detectedOverlay,
      reason: `Image height (${height}px) is below the required minimum of ${options.minHeight}px.`,
    };
  }

  // Check 2: Extreme aspect ratio / distorted images
  const maxRatio = options.maxAspectRatio || 3.5;
  const minRatio = options.minAspectRatio || 0.28;
  if (ratio > maxRatio || ratio < minRatio) {
    return {
      isValid: false,
      width,
      height,
      aspectRatio,
      qualityScore,
      format,
      isWatermarked: watermark.hasWatermark,
      detectedOverlay: watermark.detectedOverlay,
      reason: `Image has an abnormal aspect ratio (${aspectRatio}). Please upload standard landscape or portrait photos.`,
    };
  }

  return {
    isValid: true,
    width,
    height,
    aspectRatio,
    qualityScore,
    format,
    isWatermarked: watermark.hasWatermark,
    detectedOverlay: watermark.detectedOverlay,
  };
}

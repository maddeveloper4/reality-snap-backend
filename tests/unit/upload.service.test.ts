import { UploadService } from '../../src/modules/upload/upload.service';
import { detectWatermarkOrOverlay, validateImageQuality } from '../../src/utils/image-quality.util';
import { Upload } from '../../src/modules/upload/upload.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';
import fs from 'fs';
import path from 'path';

jest.mock('../../src/modules/upload/upload.model');

// Helper to create valid mock PNG buffer
function createMockPng(width: number, height: number, customMetadata?: string): Buffer {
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

describe('Unit: UploadService & Watermark Detection', () => {
  const ownerUserId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Watermark Detection', () => {
    it('should detect competitor watermark in image buffer', () => {
      const watermarkedBuffer = createMockPng(1920, 1080, 'Copyright (c) 99acres Portal Photo');
      const result = detectWatermarkOrOverlay(watermarkedBuffer);

      expect(result.hasWatermark).toBe(true);
      expect(result.detectedOverlay).toBe('99acres');
      expect(result.confidence).toBeGreaterThanOrEqual(90);
    });

    it('should return false for clean image without watermarks', () => {
      const cleanBuffer = createMockPng(1920, 1080);
      const result = detectWatermarkOrOverlay(cleanBuffer);

      expect(result.hasWatermark).toBe(false);
      expect(result.confidence).toBe(0);
    });

    it('should reject watermarked images when rejectWatermarks is true', () => {
      const watermarkedBuffer = createMockPng(1920, 1080, 'shutterstock preview sample');
      const validation = validateImageQuality(watermarkedBuffer, {
        minDimension: 1080,
        rejectWatermarks: true,
      });

      expect(validation.isValid).toBe(false);
      expect(validation.isWatermarked).toBe(true);
      expect(validation.reason).toContain('shutterstock');
    });
  });

  describe('SHA-256 Checksums & Document Integrity', () => {
    it('should accurately compute SHA-256 checksum for binary buffer', () => {
      const buf = Buffer.from('REALITY_SNAP_LEGAL_DEED_2026');
      const sha256 = UploadService.computeSha256(buf);

      expect(typeof sha256).toBe('string');
      expect(sha256).toHaveLength(64);
    });
  });

  describe('Presigned URL Generation', () => {
    it('should generate valid presigned upload URL structure', async () => {
      const result = await UploadService.generatePresignedUploadUrl({
        filename: 'drone-aerial-4k.mp4',
        contentType: 'video/mp4',
        targetFolder: 'property-videos',
        fileSize: 104857600,
      });

      expect(result.uploadUrl).toBeDefined();
      expect(result.key).toContain('property-videos');
      expect(result.key).toContain('.mp4');
      expect(result.expiresInSeconds).toBe(900);
      expect(result.headers['Content-Type']).toBe('video/mp4');
    });
  });

  describe('Secure Document Processing', () => {
    it('should process secure legal document and attach SHA-256 integrity metadata', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'document',
        originalname: 'rera_approval_telangana.pdf',
        encoding: '7bit',
        mimetype: 'application/pdf',
        size: 512000,
        buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'),
        destination: '',
        filename: '',
        path: '',
        stream: null as any,
      };

      const result = await UploadService.processSecureDocument(mockFile, {
        category: 'rera_certificate',
        documentType: 'RERA Master Plan',
        notes: 'Approved RERA certificate for Tower A',
      });

      expect(result.category).toBe('rera_certificate');
      expect(result.documentType).toBe('RERA Master Plan');
      expect(result.sha256Checksum).toBeDefined();
      expect(result.verifiedIntegrity).toBe(true);
    });
  });

  describe('File Deletion & IDOR Protection (CRIT-05)', () => {
    it('should reject invalid keys with path traversal attempts', async () => {
      await expect(UploadService.deleteFile('../../../etc/passwd')).rejects.toThrow(AppError);
      await expect(UploadService.deleteFile('/root/secret.key')).rejects.toThrow(AppError);
    });

    it('should block deletion of protected system keys and database backups', async () => {
      await expect(
        UploadService.deleteFile('backups/production/dump.gz', { id: ownerUserId, role: 'buyer' })
      ).rejects.toThrow(new AppError('Unauthorized: Access to protected system asset is prohibited', 403));

      await expect(
        UploadService.deleteFile('.env', { id: ownerUserId, role: 'buyer' })
      ).rejects.toThrow(new AppError('Unauthorized: Access to protected system asset is prohibited', 403));
    });

    it('should allow file owner to delete their own uploaded file', async () => {
      const tempFilename = `owner-del-${Date.now()}.txt`;
      const uploadDir = path.join(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, tempFilename), 'owner file');

      const mockUploadDoc = {
        _id: new Types.ObjectId(),
        key: tempFilename,
        uploadedBy: new Types.ObjectId(ownerUserId),
      };

      (Upload.findOne as jest.Mock).mockResolvedValue(mockUploadDoc);
      (Upload.findByIdAndDelete as jest.Mock).mockResolvedValue(mockUploadDoc);

      const result = await UploadService.deleteFile(tempFilename, { id: ownerUserId, role: 'buyer' });

      expect(result.message).toContain('deleted successfully');
      expect(Upload.findByIdAndDelete).toHaveBeenCalledWith(mockUploadDoc._id);
    });

    it('should reject non-owner user attempting to delete another user file with 403 Forbidden', async () => {
      const tempFilename = `other-del-${Date.now()}.txt`;

      const mockUploadDoc = {
        _id: new Types.ObjectId(),
        key: tempFilename,
        uploadedBy: new Types.ObjectId(ownerUserId),
      };

      (Upload.findOne as jest.Mock).mockResolvedValue(mockUploadDoc);

      await expect(
        UploadService.deleteFile(tempFilename, { id: otherUserId, role: 'buyer' })
      ).rejects.toThrow(new AppError('Forbidden: You do not have permission to delete this file', 403));
    });

    it('should allow admin user to delete any user uploaded file', async () => {
      const tempFilename = `admin-del-${Date.now()}.txt`;
      const uploadDir = path.join(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, tempFilename), 'admin delete test');

      const mockUploadDoc = {
        _id: new Types.ObjectId(),
        key: tempFilename,
        uploadedBy: new Types.ObjectId(ownerUserId),
      };

      (Upload.findOne as jest.Mock).mockResolvedValue(mockUploadDoc);
      (Upload.findByIdAndDelete as jest.Mock).mockResolvedValue(mockUploadDoc);

      const result = await UploadService.deleteFile(tempFilename, { id: otherUserId, role: 'admin' });

      expect(result.message).toContain('deleted successfully');
      expect(Upload.findByIdAndDelete).toHaveBeenCalledWith(mockUploadDoc._id);
    });
  });

  describe('Spool Disk Storage & Memory Protection (HIGH-03 / Item 9)', () => {
    it('should process disk-spooled files and automatically clean up temporary spool file', async () => {
      const spoolDir = path.join(process.cwd(), 'storage', 'tmp');
      if (!fs.existsSync(spoolDir)) {
        fs.mkdirSync(spoolDir, { recursive: true });
      }

      const tempSpoolPath = path.join(spoolDir, `test-spool-${Date.now()}.bin`);
      fs.writeFileSync(tempSpoolPath, 'SPOOL_VIDEO_PAYLOAD_CHUNK_DATA');

      const mockSpoolFile: Express.Multer.File = {
        fieldname: 'videos',
        originalname: 'walkthrough.mp4',
        encoding: '7bit',
        mimetype: 'video/mp4',
        size: 30,
        path: tempSpoolPath,
        destination: spoolDir,
        filename: path.basename(tempSpoolPath),
        buffer: undefined as any,
        stream: undefined as any,
      };

      (Upload.create as jest.Mock).mockResolvedValue({});

      const result = await UploadService.saveFiles([mockSpoolFile], ownerUserId);

      expect(result).toHaveLength(1);
      expect(result[0].originalname).toBe('walkthrough.mp4');
      expect(result[0].sha256).toBeDefined();

      // Verify that the temporary spool file was deleted from disk
      expect(fs.existsSync(tempSpoolPath)).toBe(false);
    });
  });
});



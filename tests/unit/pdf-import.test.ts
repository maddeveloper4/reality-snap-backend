import fs from 'fs';
import path from 'path';
import { ContentService } from '../../src/modules/content/content.service';
import { importPdfController } from '../../src/modules/content/content.controller';
import { AppError } from '../../src/utils';

// Helper to obtain a valid PDF buffer for testing
const samplePdfPath = path.resolve(__dirname, '../../../.docs/Real Estate App Requirements.pdf');
const getSamplePdfBuffer = (): Buffer => {
  if (fs.existsSync(samplePdfPath)) {
    return fs.readFileSync(samplePdfPath);
  }
  throw new Error(`Sample PDF not found at ${samplePdfPath}`);
};

describe('Unit: Magazine PDF Import Feature', () => {
  describe('ContentService.convertExtractedTextToHtml', () => {
    it('should return fallback message for empty or whitespace-only text', () => {
      expect(ContentService.convertExtractedTextToHtml('')).toBe('<p>No content available.</p>');
      expect(ContentService.convertExtractedTextToHtml('   \n\n  \t ')).toBe('<p>No content available.</p>');
    });

    it('should detect and format headers (all uppercase or short title case)', () => {
      const input = `HYDERABAD REAL ESTATE REPORT 2026\n\nMarket analysis of Telangana western corridor.`;
      const html = ContentService.convertExtractedTextToHtml(input);

      expect(html).toContain('<h2>HYDERABAD REAL ESTATE REPORT 2026</h2>');
      expect(html).toContain('<p>Market analysis of Telangana western corridor.</p>');
    });

    it('should repair hyphenated words across line wraps', () => {
      const input = `The real estate infra-\nstructure in Gachibowli has developed rapidly.`;
      const html = ContentService.convertExtractedTextToHtml(input);

      expect(html).toContain('infrastructure');
      expect(html).not.toContain('infra-');
    });

    it('should convert bullet points to unordered HTML lists', () => {
      const input = `• Prime residential locations\n• High rental yields\n• Proximity to metro corridors`;
      const html = ContentService.convertExtractedTextToHtml(input);

      expect(html).toContain('<ul>');
      expect(html).toContain('<li>Prime residential locations</li>');
      expect(html).toContain('<li>High rental yields</li>');
      expect(html).toContain('<li>Proximity to metro corridors</li>');
      expect(html).toContain('</ul>');
    });

    it('should convert numbered lines to ordered HTML lists', () => {
      const input = `1. Conduct title due diligence\n2. Verify RERA registration number\n3. Inspect occupancy certificate`;
      const html = ContentService.convertExtractedTextToHtml(input);

      expect(html).toContain('<ol>');
      expect(html).toContain('<li>Conduct title due diligence</li>');
      expect(html).toContain('<li>Verify RERA registration number</li>');
      expect(html).toContain('<li>Inspect occupancy certificate</li>');
      expect(html).toContain('</ol>');
    });

    it('should filter out standalone page numbers and page markers', () => {
      const input = `Page 1 of 12\n\nHYDERABAD REAL ESTATE\n\n25\n\nWestern corridor expansion is underway.\n\n-- 1 of 1 --`;
      const html = ContentService.convertExtractedTextToHtml(input);

      expect(html).not.toContain('<p>Page 1 of 12</p>');
      expect(html).not.toContain('<p>25</p>');
      expect(html).not.toContain('-- 1 of 1 --');
      expect(html).toContain('<h2>HYDERABAD REAL ESTATE</h2>');
      expect(html).toContain('<p>Western corridor expansion is underway.</p>');
    });

    it('should escape HTML characters safely', () => {
      const input = `Real Estate <Growth> & Investment "Projections" '2026'`;
      const html = ContentService.convertExtractedTextToHtml(input);

      expect(html).toContain('&lt;Growth&gt;');
      expect(html).toContain('&amp;');
      expect(html).toContain('&quot;Projections&quot;');
      expect(html).toContain('&#039;2026&#039;');
    });
  });

  describe('ContentService.parsePdfToHtml', () => {
    it('should throw AppError 400 when an empty buffer is provided', async () => {
      await expect(ContentService.parsePdfToHtml(Buffer.alloc(0))).rejects.toThrow(
        'Empty PDF file buffer provided'
      );
    });

    it('should throw AppError 400 when an invalid/corrupted PDF buffer is provided', async () => {
      const corruptedBuffer = Buffer.from('NOT_A_VALID_PDF_DATA_STREAM');
      await expect(ContentService.parsePdfToHtml(corruptedBuffer)).rejects.toThrow(
        /Failed to parse PDF document/
      );
    });

    it('should successfully parse a valid PDF buffer and return structured HTML', async () => {
      const pdfBuffer = getSamplePdfBuffer();
      const html = await ContentService.parsePdfToHtml(pdfBuffer);

      expect(typeof html).toBe('string');
      expect(html).toContain('Requirements');
      expect(html.startsWith('<')).toBe(true);
    });
  });

  describe('importPdfController', () => {
    let mockReq: any;
    let mockRes: any;

    beforeEach(() => {
      mockReq = {
        user: { id: 'admin-123', role: 'admin' },
        file: undefined,
        files: undefined,
      };

      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
      };
    });

    it('should throw 400 when no file is uploaded', async () => {
      const next = jest.fn();
      await importPdfController(mockReq, mockRes, next);

      expect(next).toHaveBeenCalledWith(expect.any(AppError));
      const error = next.mock.calls[0][0];
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('No PDF file uploaded');
    });

    it('should throw 400 when uploaded file is not a PDF', async () => {
      mockReq.file = {
        fieldname: 'file',
        originalname: 'test-image.png',
        mimetype: 'image/png',
        buffer: Buffer.from('fake-png-content'),
      };

      const next = jest.fn();
      await importPdfController(mockReq, mockRes, next);

      expect(next).toHaveBeenCalledWith(expect.any(AppError));
      const error = next.mock.calls[0][0];
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('must be a valid PDF document');
    });

    it('should return HTML payload with status "success" when a valid PDF is uploaded', async () => {
      const validBuffer = getSamplePdfBuffer();

      mockReq.file = {
        fieldname: 'file',
        originalname: 'article.pdf',
        mimetype: 'application/pdf',
        buffer: validBuffer,
      };

      const next = jest.fn();
      await importPdfController(mockReq, mockRes, next);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'success',
          success: true,
          data: expect.objectContaining({
            html: expect.stringContaining('Requirements'),
          }),
        })
      );
    });

    it('should accept file from req.files array when field name is dynamic (e.g. document/pdf)', async () => {
      const validBuffer = getSamplePdfBuffer();

      mockReq.files = [
        {
          fieldname: 'document',
          originalname: 'document.pdf',
          mimetype: 'application/pdf',
          buffer: validBuffer,
        },
      ];

      const next = jest.fn();
      await importPdfController(mockReq, mockRes, next);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'success',
          success: true,
          data: expect.objectContaining({
            html: expect.stringContaining('Requirements'),
          }),
        })
      );
    });
  });
});

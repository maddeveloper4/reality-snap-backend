import { buildPdf14Document } from '../../src/utils/pdf.util';

describe('Unit: PDF Utility (buildPdf14Document)', () => {
  it('should generate a valid PDF 1.4 buffer with correct header and trailer', () => {
    const lines = [
      'Reality Snap Property Brochure',
      'Location: Hyderabad, India',
      'Price: INR 1,50,00,000',
    ];

    const buffer = buildPdf14Document(lines);

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(100);

    const pdfString = buffer.toString('utf-8');

    // Header check
    expect(pdfString.startsWith('%PDF-1.4\n')).toBe(true);

    // Objects check
    expect(pdfString).toContain('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
    expect(pdfString).toContain('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj');
    expect(pdfString).toContain('/Type /Page');
    expect(pdfString).toContain('4 0 obj');
    expect(pdfString).toContain('stream\n');
    expect(pdfString).toContain('endstream\nendobj');
    expect(pdfString).toContain('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj');

    // Cross-reference table check
    expect(pdfString).toContain('xref\n0 6\n');
    expect(pdfString).toContain('0000000000 65535 f \n');
    expect(pdfString).toContain('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n');
    expect(pdfString.endsWith('%%EOF\n')).toBe(true);

    // Verify xref offset points to xref keyword
    const startXrefMatch = pdfString.match(/startxref\n(\d+)\n%%EOF/);
    expect(startXrefMatch).not.toBeNull();
    const reportedOffset = parseInt(startXrefMatch![1], 10);
    const actualXrefIndex = pdfString.indexOf('xref\n0 6\n');
    expect(reportedOffset).toBe(actualXrefIndex);
  });
});

import { PdfService } from '../../src/services/pdf.service';
import {
  renderInvoiceHtml,
  renderMagazineHtml,
  TaxInvoiceData,
  MagazineArticlePdfData,
} from '../../src/utils/pdf-templates';

describe('Unit: Backend PDF Service & Templates', () => {
  afterAll(async () => {
    await PdfService.closeBrowser();
  });

  const mockInvoiceData: TaxInvoiceData = {
    invoiceNumber: 'INV-2026-001234',
    invoiceDate: new Date('2026-09-19T10:00:00Z'),
    paymentGateway: 'Razorpay',
    paymentReference: 'pay_ABC123456789',
    status: 'paid',
    sellerDetails: {
      companyName: 'Reality Snap Technologies Private Limited',
      gstin: '36AABCR1234F1Z5',
      sacCode: '998314',
      registeredAddress: 'Plot 42, Hitech City IT Park, Madhapur, Hyderabad, Telangana - 500081, India',
      supportEmail: 'billing@realitysnap.com',
    },
    buyerDetails: {
      name: 'Shashank Builder Corp',
      email: 'builder@example.com',
      phone: '+91 9876543210',
      state: 'Telangana',
    },
    lineItems: [
      {
        description: 'Reality Snap Premium Builder Annual Subscription',
        sacCode: '998314',
        quantity: 1,
        baseAmount: 10000,
        discount: 1000,
        cgst: 810,
        sgst: 810,
        igst: 0,
        totalAmount: 10620,
      },
    ],
    financialSummary: {
      baseAmount: 9000,
      discountAmount: 1000,
      appliedCoupon: 'FESTIVE10',
      cgst: 810,
      sgst: 810,
      igst: 0,
      totalTax: 1620,
      grandTotal: 10620,
      currency: 'INR',
    },
    isTaxInvoiceVerified: true,
  };

  const mockArticleData: MagazineArticlePdfData = {
    title: 'Top 5 Real Estate Investment Corridors in Hyderabad 2026',
    slug: 'top-5-real-estate-investment-corridors-hyderabad-2026',
    summary: 'An exclusive in-depth market report examining the infrastructure boom along the Outer Ring Road.',
    content: '<p>The infrastructure growth across Western Hyderabad continues to drive aggressive capital appreciation.</p><p>Key growth corridors include Kokapet, Tellapur, and Mokila.</p>',
    coverImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab',
    category: 'market_reports',
    author: {
      name: 'Real Estate Analyst Desk',
    },
    edition: 'September 2026 Edition',
    publishedAt: new Date('2026-09-19T08:00:00Z'),
  };

  describe('Template Rendering', () => {
    it('renderInvoiceHtml should render clean GST invoice markup with proper data fields', () => {
      const html = renderInvoiceHtml(mockInvoiceData);
      expect(html).toContain('INV-2026-001234');
      expect(html).toContain('36AABCR1234F1Z5');
      expect(html).toContain('Shashank Builder Corp');
      expect(html).toContain('FESTIVE10');
      expect(html).toContain('998314');
      expect(html).toContain('₹10,620.00');
    });

    it('renderMagazineHtml should render magazine layout markup', () => {
      const html = renderMagazineHtml(mockArticleData);
      expect(html).toContain('Top 5 Real Estate Investment Corridors in Hyderabad 2026');
      expect(html).toContain('REALITY SNAP');
      expect(html).toContain('MARKET REPORTS');
      expect(html).toContain('An exclusive in-depth market report');
      expect(html).toContain('Real Estate Analyst Desk');
    });
  });

  describe('Service Generation Methods', () => {
    it('should generate invoice PDF buffer with correct options', async () => {
      const spy = jest
        .spyOn(PdfService, 'generatePdfFromHtml')
        .mockResolvedValueOnce(Buffer.from('%PDF-1.4 Mock Invoice Stream'));

      const buffer = await PdfService.generateInvoicePdf(mockInvoiceData);
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('INV-2026-001234'),
        expect.objectContaining({ format: 'A4', printBackground: true, preferCSSPageSize: true })
      );
      expect(buffer.toString('utf-8')).toContain('%PDF-1.4');
    });

    it('should generate magazine article PDF buffer with correct options', async () => {
      const spy = jest
        .spyOn(PdfService, 'generatePdfFromHtml')
        .mockResolvedValueOnce(Buffer.from('%PDF-1.4 Mock Magazine Stream'));

      const buffer = await PdfService.generateMagazineArticlePdf(mockArticleData);
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('Top 5 Real Estate Investment Corridors in Hyderabad 2026'),
        expect.objectContaining({ format: 'A4', printBackground: true, preferCSSPageSize: true })
      );
      expect(buffer.toString('utf-8')).toContain('%PDF-1.4');
    });
  });
});

export interface InvoiceLineItem {
  description: string;
  sacCode: string;
  quantity: number;
  baseAmount: number;
  discount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
}

export interface InvoiceFinancialSummary {
  baseAmount: number;
  discountAmount: number;
  appliedCoupon?: string | null;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  grandTotal: number;
  currency: string;
}

export interface TaxInvoiceData {
  invoiceNumber: string;
  invoiceDate: Date | string;
  paymentGateway?: string;
  paymentReference?: string;
  status: string;
  sellerDetails: {
    companyName: string;
    gstin: string;
    sacCode?: string;
    registeredAddress: string;
    supportEmail: string;
  };
  buyerDetails: {
    name: string;
    email?: string;
    phone?: string;
    state?: string;
  };
  lineItems: InvoiceLineItem[];
  financialSummary: InvoiceFinancialSummary;
  isTaxInvoiceVerified?: boolean;
}

function escapeHtml(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatCurrency(amount: number | undefined): string {
  if (typeof amount !== 'number' || isNaN(amount)) return '₹0.00';
  return '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateVal: Date | string | undefined): string {
  if (!dateVal) return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const d = new Date(dateVal);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function renderInvoiceHtml(data: TaxInvoiceData): string {
  const lineItemsHtml = (data.lineItems || [])
    .map(
      (item, idx) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0; text-align: center; color: #64748B;">${idx + 1}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0;">
          <div style="font-weight: 600; color: #1E293B;">${escapeHtml(item.description)}</div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">SAC Code: ${escapeHtml(item.sacCode || data.sellerDetails.sacCode || '998314')}</div>
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0; text-align: center; color: #1E293B;">${item.quantity || 1}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0; text-align: right; color: #1E293B;">${formatCurrency(item.baseAmount)}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0; text-align: right; color: #E11D48;">${item.discount > 0 ? '-' + formatCurrency(item.discount) : '—'}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0; text-align: right; color: #64748B;">${formatCurrency((item.cgst || 0) + (item.sgst || 0) + (item.igst || 0))}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E2E8F0; text-align: right; font-weight: 700; color: #0F172A;">${formatCurrency(item.totalAmount)}</td>
      </tr>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tax Invoice - ${escapeHtml(data.invoiceNumber)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 15mm 15mm 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 12px;
      line-height: 1.5;
      color: #1E293B;
      background-color: #FFFFFF;
      padding: 20px;
    }
    .invoice-container {
      max-width: 800px;
      margin: 0 auto;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 800;
      color: #1D4ED8;
      letter-spacing: -0.5px;
    }
    .badge-invoice {
      display: inline-block;
      background: #EFF6FF;
      color: #1D4ED8;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 4px;
      letter-spacing: 0.5px;
      margin-top: 4px;
    }
    .status-badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      background: #DCFCE7;
      color: #15803D;
    }
    .info-grid {
      display: table;
      width: 100%;
      margin-bottom: 24px;
    }
    .info-col {
      display: table-cell;
      width: 50%;
      vertical-align: top;
    }
    .info-box {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 14px 16px;
      margin-right: 8px;
    }
    .info-box.right {
      margin-right: 0;
      margin-left: 8px;
    }
    .box-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      color: #64748B;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 4px;
    }
    .line-items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
      font-size: 12px;
    }
    .line-items-table th {
      background: #F1F5F9;
      color: #475569;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 10px 12px;
      border-bottom: 2px solid #CBD5E1;
    }
    .summary-table {
      width: 100%;
      border-collapse: collapse;
    }
    .summary-table td {
      padding: 6px 12px;
      font-size: 12px;
    }
    .grand-total-row td {
      border-top: 2px solid #1E293B;
      border-bottom: 2px solid #1E293B;
      padding: 10px 12px;
      font-size: 15px;
      font-weight: 800;
      color: #0F172A;
    }
    .footer-note {
      margin-top: 36px;
      padding-top: 16px;
      border-top: 1px solid #E2E8F0;
      font-size: 10px;
      color: #64748B;
      text-align: center;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <!-- Header -->
    <table class="header-table">
      <tr>
        <td style="vertical-align: top;">
          <div class="brand-title">REALITY SNAP</div>
          <div style="font-size: 11px; color: #64748B; margin-top: 2px;">India's Next-Gen Real Estate Marketplace</div>
          <div class="badge-invoice">ORIGINAL TAX INVOICE</div>
        </td>
        <td style="text-align: right; vertical-align: top;">
          <div style="font-size: 14px; font-weight: 800; color: #0F172A;"># ${escapeHtml(data.invoiceNumber)}</div>
          <div style="font-size: 11px; color: #64748B; margin-top: 4px;">Date of Issue: <strong>${formatDate(data.invoiceDate)}</strong></div>
          <div style="margin-top: 6px;">
            <span class="status-badge">${escapeHtml(data.status || 'PAID')}</span>
          </div>
        </td>
      </tr>
    </table>

    <!-- Billing Info -->
    <div class="info-grid">
      <div class="info-col">
        <div class="info-box">
          <div class="box-title">Billed By (Seller / Service Provider)</div>
          <div style="font-weight: 700; color: #0F172A; font-size: 13px;">${escapeHtml(data.sellerDetails.companyName)}</div>
          <div style="color: #475569; margin-top: 4px;">${escapeHtml(data.sellerDetails.registeredAddress)}</div>
          <div style="margin-top: 6px; font-weight: 600; color: #334155;">GSTIN: <span style="font-family: monospace; font-size: 12px; color: #0F172A;">${escapeHtml(data.sellerDetails.gstin)}</span></div>
          <div style="color: #64748B; margin-top: 2px;">Email: ${escapeHtml(data.sellerDetails.supportEmail)}</div>
        </div>
      </div>
      <div class="info-col">
        <div class="info-box right">
          <div class="box-title">Billed To (Customer / Subscriber)</div>
          <div style="font-weight: 700; color: #0F172A; font-size: 13px;">${escapeHtml(data.buyerDetails.name)}</div>
          <div style="color: #475569; margin-top: 4px;">Email: ${escapeHtml(data.buyerDetails.email || '—')}</div>
          <div style="color: #475569; margin-top: 2px;">Phone: ${escapeHtml(data.buyerDetails.phone || '—')}</div>
          <div style="margin-top: 6px; color: #334155;">State of Supply: <strong>${escapeHtml(data.buyerDetails.state || 'Telangana')}</strong></div>
          <div style="color: #64748B; margin-top: 2px; font-size: 11px;">Payment Ref: ${escapeHtml(data.paymentReference || 'N/A')} (${escapeHtml(data.paymentGateway || 'Online')})</div>
        </div>
      </div>
    </div>

    <!-- Line Items -->
    <table class="line-items-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">#</th>
          <th style="width: 45%; text-align: left;">Item Description</th>
          <th style="width: 8%; text-align: center;">Qty</th>
          <th style="width: 14%; text-align: right;">Base Rate</th>
          <th style="width: 10%; text-align: right;">Discount</th>
          <th style="width: 10%; text-align: right;">GST</th>
          <th style="width: 18%; text-align: right;">Total Amount</th>
        </tr>
      </thead>
      <tbody>
        ${lineItemsHtml}
      </tbody>
    </table>

    <!-- Financial Summary Breakdown -->
    <div style="display: table; width: 100%; margin-top: 10px;">
      <div style="display: table-cell; width: 50%; vertical-align: top; padding-right: 20px;">
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 14px;">
          <div style="font-weight: 700; font-size: 11px; color: #475569; text-transform: uppercase; margin-bottom: 6px;">Statutory Notes</div>
          <p style="font-size: 11px; color: #64748B; line-height: 1.5;">
            • GST applicable at 18% (CGST 9% + SGST 9% for Intra-State or IGST 18% for Inter-State supplies) under SAC code 998314 (Information Technology Software and Platform Services).<br>
            • This is an electronically generated and digitally authenticated tax invoice. No physical signature is required.
          </p>
        </div>
      </div>
      <div style="display: table-cell; width: 50%; vertical-align: top;">
        <table class="summary-table">
          <tr>
            <td style="color: #64748B;">Taxable Base Amount:</td>
            <td style="text-align: right; font-weight: 600;">${formatCurrency(data.financialSummary.baseAmount)}</td>
          </tr>
          ${
            data.financialSummary.discountAmount > 0
              ? `<tr>
                  <td style="color: #E11D48;">Discount ${data.financialSummary.appliedCoupon ? `(${escapeHtml(data.financialSummary.appliedCoupon)})` : ''}:</td>
                  <td style="text-align: right; font-weight: 600; color: #E11D48;">- ${formatCurrency(data.financialSummary.discountAmount)}</td>
                </tr>`
              : ''
          }
          <tr>
            <td style="color: #64748B;">CGST (9%):</td>
            <td style="text-align: right; font-weight: 600;">${formatCurrency(data.financialSummary.cgst)}</td>
          </tr>
          <tr>
            <td style="color: #64748B;">SGST (9%):</td>
            <td style="text-align: right; font-weight: 600;">${formatCurrency(data.financialSummary.sgst)}</td>
          </tr>
          ${
            (data.financialSummary.igst || 0) > 0
              ? `<tr>
                  <td style="color: #64748B;">IGST (18%):</td>
                  <td style="text-align: right; font-weight: 600;">${formatCurrency(data.financialSummary.igst)}</td>
                </tr>`
              : ''
          }
          <tr>
            <td style="color: #64748B;">Total Tax Amount:</td>
            <td style="text-align: right; font-weight: 600;">${formatCurrency(data.financialSummary.totalTax)}</td>
          </tr>
          <tr class="grand-total-row">
            <td>Grand Total (${escapeHtml(data.financialSummary.currency || 'INR')}):</td>
            <td style="text-align: right;">${formatCurrency(data.financialSummary.grandTotal)}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer-note">
      <strong>Reality Snap Technologies Private Limited</strong> &bull; Registered in India &bull; GSTIN: ${escapeHtml(data.sellerDetails.gstin)}<br>
      For any billing discrepancies or support inquiries, contact billing@realitysnap.com.<br>
      Thank you for choosing Reality Snap!
    </div>
  </div>
</body>
</html>`;
}

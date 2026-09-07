const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const serverDir = path.resolve(__dirname, '..');

const reportFiles = [
  {
    id: 'master',
    title: 'Master Full-System End-to-End Audit Report',
    file: 'BACKEND_FULL_SYSTEM_AUDIT_REPORT.md',
    badge: 'Master Overview (All 25 Modules)',
  },
  {
    id: 'property',
    title: 'Domain 1: Property & Geospatial Search Lifecycle',
    file: 'BACKEND_PROPERTY_E2E_TEST_REPORT.md',
    badge: 'Property & Search (39 Tests)',
  },
  {
    id: 'auth-user',
    title: 'Domain 2: Identity, Auth & KYC Governance Lifecycle',
    file: 'BACKEND_AUTH_USER_E2E_TEST_REPORT.md',
    badge: 'Auth, Users & KYC (24 Tests)',
  },
  {
    id: 'builder-project',
    title: 'Domain 3: Commercial Development, Builders & Projects',
    file: 'BACKEND_BUILDER_PROJECT_E2E_TEST_REPORT.md',
    badge: 'Builders & Projects (22 Tests)',
  },
  {
    id: 'auction',
    title: 'Domain 4: Auctions, Escrow & Live Bidding Lifecycle',
    file: 'BACKEND_AUCTION_E2E_TEST_REPORT.md',
    badge: 'Auctions & Live Bidding (17 Tests)',
  },
  {
    id: 'lead-crm',
    title: 'Domain 5: CRM Leads, Webhooks & Pipeline Lifecycle',
    file: 'BACKEND_LEAD_CRM_E2E_TEST_REPORT.md',
    badge: 'CRM Leads & Webhooks (17 Tests)',
  },
  {
    id: 'payment',
    title: 'Domain 6: Payments, Subscriptions, Upgrades & Invoicing',
    file: 'BACKEND_PAYMENT_SUBSCRIPTION_E2E_TEST_REPORT.md',
    badge: 'Payments & Subscriptions (14 Tests)',
  },
  {
    id: 'engagement',
    title: 'Domain 7: Direct Messaging, Reviews, Q&A & Support SLA',
    file: 'BACKEND_ENGAGEMENT_SUPPORT_E2E_TEST_REPORT.md',
    badge: 'Chat, Review, QA & Support (32 Tests)',
  },
  {
    id: 'admin-vendor',
    title: 'Domain 8: Vendor Services, Marketing, Admin RBAC & Backups',
    file: 'BACKEND_ADMIN_VENDOR_E2E_TEST_REPORT.md',
    badge: 'Vendors, Ads, Admin & Health (33 Tests)',
  },
];

console.log('Reading and parsing report markdown files...');

function parseMarkdown(md) {
  // Use npx marked with gfm enabled
  return execSync('npx -y marked --gfm', {
    input: md,
    maxBuffer: 50 * 1024 * 1024,
  }).toString();
}

let sectionsHtml = '';

reportFiles.forEach((rep, index) => {
  const filePath = path.join(serverDir, rep.file);
  if (!fs.existsSync(filePath)) {
    console.error(`Warning: ${rep.file} not found at ${filePath}`);
    return;
  }

  const rawMd = fs.readFileSync(filePath, 'utf8');
  let htmlContent = parseMarkdown(rawMd);

  // Beautify status badges in HTML
  htmlContent = htmlContent
    .replace(/<strong>PASS<\/strong>/g, '<span class="badge pass">PASS</span>')
    .replace(/<strong>100% PASSING<\/strong>/g, '<span class="badge success">100% PASSING</span>')
    .replace(/<code>POST<\/code>/g, '<span class="method post">POST</span>')
    .replace(/<code>GET<\/code>/g, '<span class="method get">GET</span>')
    .replace(/<code>PATCH<\/code>/g, '<span class="method patch">PATCH</span>')
    .replace(/<code>PUT<\/code>/g, '<span class="method put">PUT</span>')
    .replace(/<code>DELETE<\/code>/g, '<span class="method delete">DELETE</span>');

  sectionsHtml += `
    <div class="report-section ${index > 0 ? 'page-break' : ''}" id="${rep.id}">
      <div class="section-header-banner">
        <span class="section-badge">${rep.badge}</span>
        <span class="section-index">Report Section ${index + 1} of ${reportFiles.length}</span>
      </div>
      <div class="report-body">
        ${htmlContent}
      </div>
    </div>
  `;
});

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Reality-Snap Backend: Complete E2E Audit & Verification Report</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

    @page {
      size: A4;
      margin: 16mm 14mm 16mm 14mm;
      @bottom-right {
        content: counter(page);
      }
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      background: #ffffff;
      line-height: 1.55;
      font-size: 11pt;
      margin: 0;
      padding: 0;
    }

    /* Page Breaks */
    .page-break {
      page-break-before: always;
      break-before: page;
    }

    /* Cover Page */
    .cover-page {
      min-height: 95vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 40px 20px;
      page-break-after: always;
      break-after: page;
      border-bottom: 2px solid #e2e8f0;
    }

    .cover-header {
      border-bottom: 4px solid #2563eb;
      padding-bottom: 25px;
    }

    .cover-brand {
      font-size: 24pt;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.5px;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .cover-subtitle {
      font-size: 13pt;
      color: #64748b;
      font-weight: 500;
      margin-top: 6px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .cover-title-box {
      margin: 60px 0;
    }

    .cover-title {
      font-size: 32pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.2;
      margin: 0 0 16px 0;
      letter-spacing: -0.8px;
    }

    .cover-description {
      font-size: 13pt;
      color: #334155;
      line-height: 1.6;
      max-width: 90%;
    }

    .cover-meta-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 20px;
      margin-top: 30px;
    }

    .meta-card {
      display: flex;
      flex-direction: column;
    }

    .meta-card-label {
      font-size: 9pt;
      color: #64748b;
      text-transform: uppercase;
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .meta-card-value {
      font-size: 13pt;
      color: #0f172a;
      font-weight: 700;
      margin-top: 4px;
    }

    .meta-card-value.highlight {
      color: #059669;
    }

    .toc-card {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 24px;
      margin-top: 20px;
    }

    .toc-title {
      font-size: 14pt;
      font-weight: 700;
      color: #0f172a;
      margin-top: 0;
      margin-bottom: 14px;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 8px;
    }

    .toc-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 24px;
    }

    .toc-list li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10pt;
      color: #334155;
      padding: 4px 0;
      border-bottom: 1px dashed #e2e8f0;
    }

    .toc-list li .sec-num {
      font-weight: 700;
      color: #2563eb;
      margin-right: 8px;
    }

    .toc-list li .sec-name {
      font-weight: 600;
      flex-grow: 1;
    }

    .toc-list li .sec-badge {
      font-size: 8pt;
      background: #e2e8f0;
      padding: 2px 8px;
      border-radius: 12px;
      font-weight: 600;
      color: #475569;
    }

    .cover-footer {
      font-size: 9pt;
      color: #94a3b8;
      border-top: 1px solid #e2e8f0;
      padding-top: 15px;
      display: flex;
      justify-content: space-between;
    }

    /* Section Banner */
    .section-header-banner {
      background: #f1f5f9;
      border-left: 4px solid #2563eb;
      padding: 8px 16px;
      border-radius: 0 6px 6px 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }

    .section-badge {
      font-size: 9.5pt;
      font-weight: 700;
      color: #1e40af;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .section-index {
      font-size: 8.5pt;
      font-weight: 600;
      color: #64748b;
    }

    /* Report Content Typography */
    h1 {
      font-size: 20pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 0;
      margin-bottom: 16px;
      line-height: 1.25;
      letter-spacing: -0.4px;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 8px;
    }

    h2 {
      font-size: 14pt;
      font-weight: 700;
      color: #0f172a;
      margin-top: 24px;
      margin-bottom: 12px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
    }

    h3 {
      font-size: 12pt;
      font-weight: 700;
      color: #1e293b;
      margin-top: 18px;
      margin-bottom: 8px;
    }

    p {
      margin-top: 0;
      margin-bottom: 12px;
    }

    ul, ol {
      margin-top: 0;
      margin-bottom: 12px;
      padding-left: 22px;
    }

    li {
      margin-bottom: 4px;
    }

    hr {
      border: none;
      border-top: 1px solid #e2e8f0;
      margin: 24px 0;
    }

    /* Tables */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0 24px 0;
      font-size: 9pt;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
      page-break-inside: auto;
    }

    tr {
      page-break-inside: avoid;
      page-break-after: auto;
    }

    thead {
      display: table-header-group;
    }

    th {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      text-align: left;
      padding: 8px 10px;
      border-bottom: 2px solid #cbd5e1;
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    td {
      padding: 7px 10px;
      border-bottom: 1px solid #e2e8f0;
      color: #334155;
      vertical-align: top;
      word-break: break-word;
    }

    tbody tr:nth-child(even) {
      background: #f8fafc;
    }

    tbody tr:hover {
      background: #f1f5f9;
    }

    /* Badges & Pills */
    .badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 7.5pt;
      font-weight: 700;
      letter-spacing: 0.3px;
      text-transform: uppercase;
    }

    .badge.pass {
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #bbf7d0;
    }

    .badge.success {
      background: #059669;
      color: #ffffff;
    }

    .method {
      display: inline-block;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 7.5pt;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
    }

    .method.get {
      background: #e0f2fe;
      color: #0369a1;
      border: 1px solid #bae6fd;
    }

    .method.post {
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #bbf7d0;
    }

    .method.patch {
      background: #fef3c7;
      color: #b45309;
      border: 1px solid #fde68a;
    }

    .method.put {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
    }

    .method.delete {
      background: #fee2e2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 8.5pt;
      background: #f1f5f9;
      color: #0f172a;
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
    }

    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 14px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 8.5pt;
      line-height: 1.45;
      page-break-inside: avoid;
    }

    pre code {
      background: transparent;
      color: inherit;
      padding: 0;
      border: none;
    }

    blockquote {
      border-left: 4px solid #3b82f6;
      background: #eff6ff;
      margin: 16px 0;
      padding: 10px 16px;
      color: #1e40af;
      border-radius: 0 6px 6px 0;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>

  <!-- COVER PAGE -->
  <div class="cover-page">
    <div class="cover-header">
      <div class="cover-brand">Reality-Snap</div>
      <div class="cover-subtitle">Enterprise Real Estate Platform · Backend Engineering Quality Assurance</div>
    </div>

    <div class="cover-title-box">
      <h1 class="cover-title">Full Backend End-to-End System Audit & Verification Report</h1>
      <div class="cover-description">
        Comprehensive automated lifecycle verification, transactional integrity testing, and security boundary audit across all <strong>25 backend modules</strong> and <strong>8 business domains</strong> in the Reality-Snap Node.js/Express/TypeScript hybrid monolith.
      </div>

      <div class="cover-meta-grid">
        <div class="meta-card">
          <span class="meta-card-label">Total Tests Executed</span>
          <span class="meta-card-value">198 Tests</span>
        </div>
        <div class="meta-card">
          <span class="meta-card-label">Pass Rate</span>
          <span class="meta-card-value highlight">100% Passed (0 Failures)</span>
        </div>
        <div class="meta-card">
          <span class="meta-card-label">Architecture</span>
          <span class="meta-card-value">25 Modules (Mongoose)</span>
        </div>
        <div class="meta-card">
          <span class="meta-card-label">Production Logic Status</span>
          <span class="meta-card-value highlight">0 Code Changes</span>
        </div>
      </div>
    </div>

    <div class="toc-card">
      <h3 class="toc-title">Audit Report Table of Contents</h3>
      <ul class="toc-list">
        <li>
          <span class="sec-num">01</span>
          <span class="sec-name">Master System Audit & Quality Scorecard</span>
          <span class="sec-badge">Full System</span>
        </li>
        <li>
          <span class="sec-num">02</span>
          <span class="sec-name">Property Catalogue & Geospatial Search</span>
          <span class="sec-badge">39 Tests</span>
        </li>
        <li>
          <span class="sec-num">03</span>
          <span class="sec-name">Identity, Authentication & KYC Governance</span>
          <span class="sec-badge">24 Tests</span>
        </li>
        <li>
          <span class="sec-num">04</span>
          <span class="sec-name">Commercial Projects & Builders</span>
          <span class="sec-badge">22 Tests</span>
        </li>
        <li>
          <span class="sec-num">05</span>
          <span class="sec-name">Auctions, Escrow & Live Bidding</span>
          <span class="sec-badge">17 Tests</span>
        </li>
        <li>
          <span class="sec-num">06</span>
          <span class="sec-name">CRM Leads, Webhooks & Pipeline</span>
          <span class="sec-badge">17 Tests</span>
        </li>
        <li>
          <span class="sec-num">07</span>
          <span class="sec-name">Payments, Subscriptions & Invoicing</span>
          <span class="sec-badge">14 Tests</span>
        </li>
        <li>
          <span class="sec-num">08</span>
          <span class="sec-name">Direct Messaging, Reviews, Q&A & Support SLA</span>
          <span class="sec-badge">32 Tests</span>
        </li>
        <li>
          <span class="sec-num">09</span>
          <span class="sec-name">Vendors, Ads, Admin RBAC & Backups</span>
          <span class="sec-badge">33 Tests</span>
        </li>
        <li>
          <span class="sec-num">10</span>
          <span class="sec-name">Final Production Readiness Assessment</span>
          <span class="sec-badge">Approved</span>
        </li>
      </ul>
    </div>

    <div class="cover-footer">
      <span>Date: September 7, 2026 · Release Candidate 1.0</span>
      <span>Engineered by Deepmind Advanced Agentic Pair Programming</span>
    </div>
  </div>

  <!-- REPORT SECTIONS -->
  ${sectionsHtml}

</body>
</html>
`;

const outputHtmlPath = path.join(serverDir, 'Reality-Snap_Complete_E2E_Audit_Report.html');
const outputPdfPath = path.join(serverDir, 'Reality-Snap_Complete_Backend_E2E_Audit_Report.pdf');

fs.writeFileSync(outputHtmlPath, fullHtml, 'utf8');
console.log(`Generated HTML master document at: ${outputHtmlPath}`);

console.log('Rendering PDF with Microsoft Edge headless...');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const { spawnSync } = require('child_process');

const edgeArgs = [
  '--headless=new',
  '--disable-gpu',
  `--print-to-pdf=${outputPdfPath}`,
  '--no-pdf-header-footer',
  `file:///${outputHtmlPath.replace(/\\/g, '/')}`
];

try {
  const result = spawnSync(edgePath, edgeArgs, { stdio: 'inherit' });
  if (result.status !== 0 && result.status !== null) {
    throw new Error(`Edge exited with code ${result.status}`);
  }
  console.log(`Successfully generated PDF report at: ${outputPdfPath}`);
  const stats = fs.statSync(outputPdfPath);
  console.log(`PDF File Size: ${(stats.size / 1024).toFixed(1)} KB`);
} catch (err) {
  console.error('Error generating PDF with Edge:', err);
  process.exit(1);
}

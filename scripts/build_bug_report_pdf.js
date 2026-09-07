const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const mdPath = path.join(__dirname, '..', 'BACKEND_BUGS_AND_DISCREPANCIES_REPORT.md');
const htmlPath = path.join(__dirname, '..', 'BACKEND_BUGS_AND_DISCREPANCIES_REPORT.html');
const pdfPath = path.join(__dirname, '..', 'Reality-Snap_Backend_Bug_and_Discrepancies_Report.pdf');

console.log('Reading BACKEND_BUGS_AND_DISCREPANCIES_REPORT.md...');
const mdContent = fs.readFileSync(mdPath, 'utf8');

console.log('Parsing markdown via npx marked...');
const bodyHtml = execSync('npx -y marked --gfm', {
  input: mdContent,
  maxBuffer: 50 * 1024 * 1024,
}).toString();

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Reality-Snap Backend: Comprehensive Bug & Architectural Discrepancies Report</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');
    :root {
      --bg-primary: #0b0f19;
      --bg-secondary: #111827;
      --bg-card: #1e293b;
      --text-primary: #f8fafc;
      --text-muted: #94a3b8;
      --accent-indigo: #6366f1;
      --accent-cyan: #06b6d4;
      --border-color: #334155;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg-primary);
      color: var(--text-primary);
      line-height: 1.6;
      padding: 40px;
      font-size: 13.5px;
    }
    h1, h2, h3, h4 { color: #ffffff; font-weight: 700; }
    h1 { font-size: 26px; border-bottom: 2px solid var(--accent-indigo); padding-bottom: 12px; }
    h2 { font-size: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 8px; margin-top: 28px; }
    h3 { font-size: 16px; margin-top: 20px; }
    h4 { font-size: 14.5px; color: var(--accent-cyan); margin-top: 16px; margin-bottom: 4px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      background: var(--bg-secondary);
      border-radius: 8px;
      overflow: hidden;
      font-size: 11.5px;
    }
    th {
      background: #1e293b;
      color: #38bdf8;
      font-weight: 600;
      text-align: left;
      padding: 10px 10px;
      border: 1px solid var(--border-color);
    }
    td {
      padding: 8px 10px;
      border: 1px solid var(--border-color);
      vertical-align: top;
    }
    tr:nth-child(even) { background: #131d2e; }
    code {
      font-family: 'JetBrains Mono', monospace;
      background: #1e293b;
      padding: 2px 5px;
      border-radius: 4px;
      color: #38bdf8;
      font-size: 11px;
    }
    pre {
      background: #0f172a;
      padding: 14px;
      border-radius: 6px;
      border: 1px solid var(--border-color);
      overflow-x: auto;
    }
    pre code { background: none; padding: 0; }
    hr { border: none; border-top: 1px solid var(--border-color); margin: 30px 0; }
    ul { padding-left: 20px; }
    li { margin-bottom: 4px; }
    @page { margin: 15mm; size: A4 portrait; }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

fs.writeFileSync(htmlPath, fullHtml, 'utf8');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
if (fs.existsSync(edgePath)) {
  console.log('Rendering PDF with Microsoft Edge headless...');
  const args = [
    '--headless',
    '--disable-gpu',
    '--run-all-compositor-stages-before-draw',
    '--print-to-pdf-no-header',
    `--print-to-pdf=${pdfPath}`,
    htmlPath
  ];
  spawnSync(edgePath, args, { stdio: 'inherit' });
  console.log('PDF generated successfully at:', pdfPath);
}

export interface MagazineArticlePdfData {
  title: string;
  slug?: string;
  content: string;
  summary?: string;
  coverImage?: string;
  category?: string;
  author?: {
    name?: string;
    avatar?: string;
  };
  edition?: string;
  publishedAt?: Date | string;
  createdAt?: Date | string;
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

function formatDate(dateVal: Date | string | undefined): string {
  if (!dateVal) return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const d = new Date(dateVal);
  return d.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function renderMagazineHtml(article: MagazineArticlePdfData): string {
  const categoryFormatted = (article.category || 'Special Feature').replace(/_/g, ' ').toUpperCase();
  const authorName = article.author?.name || 'Reality Snap Editorial Team';
  const pubDate = formatDate(article.publishedAt || article.createdAt);

  // If content contains raw markdown or simple paragraphs, wrap into clean paragraphs if needed
  let formattedContent = article.content || '';
  if (!formattedContent.includes('<p>') && !formattedContent.includes('<div>')) {
    formattedContent = formattedContent
      .split(/\n\n+/)
      .map(p => `<p>${escapeHtml(p.trim())}</p>`)
      .join('');
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(article.title)} - Reality Snap Magazine</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 20mm 20mm 20mm 20mm;
      @bottom-right {
        content: counter(page);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 9px;
        color: #94A3B8;
      }
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: "Georgia", Cambria, "Times New Roman", Times, serif;
      font-size: 13px;
      line-height: 1.8;
      color: #1E293B;
      background-color: #FFFFFF;
      padding: 10px;
    }
    .magazine-header {
      border-bottom: 3px double #0F172A;
      padding-bottom: 16px;
      margin-bottom: 24px;
      display: table;
      width: 100%;
    }
    .mag-branding {
      display: table-cell;
      vertical-align: bottom;
    }
    .mag-logo {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 26px;
      font-weight: 900;
      letter-spacing: 2px;
      color: #0B2047;
      text-transform: uppercase;
    }
    .mag-sub {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 3px;
      color: #0E9B00;
      text-transform: uppercase;
      margin-top: 2px;
    }
    .mag-edition {
      display: table-cell;
      text-align: right;
      vertical-align: bottom;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11px;
      color: #64748B;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .category-tag {
      display: inline-block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: #0E9B00;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .article-title {
      font-size: 28px;
      font-weight: 800;
      line-height: 1.25;
      color: #0B2047;
      margin-bottom: 14px;
      letter-spacing: -0.5px;
    }
    .meta-bar {
      display: table;
      width: 100%;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11px;
      color: #64748B;
      padding-bottom: 16px;
      margin-bottom: 20px;
      border-bottom: 1px solid #E2E8F0;
    }
    .meta-author {
      display: table-cell;
      font-weight: 600;
      color: #334155;
    }
    .meta-date {
      display: table-cell;
      text-align: right;
    }
    .lead-summary {
      font-size: 15px;
      font-style: italic;
      color: #334155;
      line-height: 1.6;
      background: #F8FAFC;
      border-left: 4px solid #0E9B00;
      padding: 16px 20px;
      margin-bottom: 24px;
      border-radius: 0 8px 8px 0;
    }
    .cover-image-container {
      width: 100%;
      max-height: 400px;
      overflow: hidden;
      border-radius: 12px;
      margin-bottom: 24px;
      page-break-inside: avoid;
    }
    .cover-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .article-body {
      text-align: justify;
      color: #1E293B;
      font-size: 13px;
    }
    .article-body p {
      margin-bottom: 16px;
      line-height: 1.8;
    }
    .article-body h1, .article-body h2, .article-body h3 {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0B2047;
      margin-top: 24px;
      margin-bottom: 12px;
      page-break-after: avoid;
    }
    .article-body h1 { font-size: 20px; font-weight: 700; }
    .article-body h2 { font-size: 17px; font-weight: 700; }
    .article-body h3 { font-size: 15px; font-weight: 600; color: #0E9B00; }
    .article-body img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      margin: 16px 0;
      page-break-inside: avoid;
    }
    .magazine-footer {
      margin-top: 40px;
      padding-top: 16px;
      border-top: 1px solid #CBD5E1;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 10px;
      color: #94A3B8;
      display: table;
      width: 100%;
      page-break-inside: avoid;
    }
    .footer-left { display: table-cell; }
    .footer-right { display: table-cell; text-align: right; }
  </style>
</head>
<body>
  <div class="magazine-container">
    <!-- Header -->
    <div class="magazine-header">
      <div class="mag-branding">
        <div class="mag-logo">REALITY SNAP</div>
        <div class="mag-sub">DIGITAL PRINT EDITION &bull; HYDERABAD</div>
      </div>
      <div class="mag-edition">
        ${escapeHtml(article.edition || 'Monthly Edition')} &bull; ${escapeHtml(pubDate)}
      </div>
    </div>

    <!-- Category & Title -->
    <div class="category-tag">&bull; ${escapeHtml(categoryFormatted)} &bull;</div>
    <h1 class="article-title">${escapeHtml(article.title)}</h1>

    <!-- Meta Info -->
    <div class="meta-bar">
      <div class="meta-author">By ${escapeHtml(authorName)}</div>
      <div class="meta-date">Published on ${escapeHtml(pubDate)}</div>
    </div>

    <!-- Lead Summary -->
    ${article.summary ? `<div class="lead-summary">${escapeHtml(article.summary)}</div>` : ''}

    <!-- Cover Image -->
    ${
      article.coverImage
        ? `<div class="cover-image-container">
             <img src="${escapeHtml(article.coverImage)}" alt="${escapeHtml(article.title)}" class="cover-image" />
           </div>`
        : ''
    }

    <!-- Article Content -->
    <div class="article-body">
      ${formattedContent}
    </div>

    <!-- Footer -->
    <div class="magazine-footer">
      <div class="footer-left">Reality Snap Magazine &bull; Exclusive Market Intelligence</div>
      <div class="footer-right">realitysnap.in</div>
    </div>
  </div>
</body>
</html>`;
}

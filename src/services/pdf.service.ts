import type { Browser, PDFOptions } from 'puppeteer';
import { logger } from '../config/logger.config';
import {
  TaxInvoiceData,
  renderInvoiceHtml,
  MagazineArticlePdfData,
  renderMagazineHtml,
} from '../utils/pdf-templates';

let puppeteerLib: any = null;

async function getPuppeteerLib() {
  if (!puppeteerLib) {
    try {
      const dynamicImport = new Function('specifier', 'return import(specifier)');
      const mod = await dynamicImport('puppeteer');
      puppeteerLib = mod.default || mod;
    } catch {
      puppeteerLib = require('puppeteer');
    }
  }
  return puppeteerLib;
}

export class PdfService {
  private static browserInstance: Browser | null = null;
  private static isLaunching = false;

  /**
   * Lazily acquires or re-initializes a shared headless Puppeteer browser instance.
   */
  private static async getBrowser(): Promise<Browser> {
    if (this.browserInstance && this.browserInstance.connected) {
      return this.browserInstance;
    }

    if (this.isLaunching) {
      // Small backoff wait if another request is currently launching the browser
      await new Promise((resolve) => setTimeout(resolve, 300));
      return this.getBrowser();
    }

    try {
      this.isLaunching = true;
      logger.info('Launching Puppeteer headless browser instance for server-side PDF generation...');

      const puppeteer = await getPuppeteerLib();
      const browser: Browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run',
          '--no-zygote',
          '--font-render-hinting=none',
        ],
      });

      this.browserInstance = browser;

      browser.on('disconnected', () => {
        logger.warn('Puppeteer browser disconnected. Will recreate upon next request.');
        PdfService.browserInstance = null;
      });

      return browser;
    } catch (error) {
      logger.error({ err: error }, 'Failed to launch Puppeteer browser instance');
      throw error;
    } finally {
      this.isLaunching = false;
    }
  }

  /**
   * Converts an arbitrary HTML string into a PDF Buffer using the shared browser instance.
   */
  static async generatePdfFromHtml(
    html: string,
    options: PDFOptions = {}
  ): Promise<Buffer> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      // Set viewport and content
      await page.setViewport({ width: 1200, height: 1600 });
      await page.setContent(html, {
        waitUntil: ['load', 'domcontentloaded'],
        timeout: 30000,
      });

      const defaultOptions: PDFOptions = {
        format: 'A4',
        printBackground: true,
        margin: {
          top: '15mm',
          right: '15mm',
          bottom: '15mm',
          left: '15mm',
        },
      };

      const pdfUint8Array = await page.pdf({
        ...defaultOptions,
        ...options,
      });

      return Buffer.from(pdfUint8Array);
    } catch (error) {
      logger.error({ err: error }, 'Error rendering HTML to PDF via Puppeteer');
      throw error;
    } finally {
      await page.close().catch(() => {});
    }
  }

  /**
   * Generates an official Indian GST Tax Invoice PDF Buffer.
   */
  static async generateInvoicePdf(invoiceData: TaxInvoiceData): Promise<Buffer> {
    const html = renderInvoiceHtml(invoiceData);
    return this.generatePdfFromHtml(html, {
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
  }

  /**
   * Generates a digital print edition Magazine Article PDF Buffer.
   */
  static async generateMagazineArticlePdf(
    articleData: MagazineArticlePdfData
  ): Promise<Buffer> {
    const html = renderMagazineHtml(articleData);
    return this.generatePdfFromHtml(html, {
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
  }

  /**
   * Closes the singleton browser instance during process shutdown.
   */
  static async closeBrowser(): Promise<void> {
    if (this.browserInstance) {
      try {
        await this.browserInstance.close();
        logger.info('Puppeteer browser instance closed.');
      } catch (err) {
        logger.error({ err }, 'Error closing Puppeteer browser instance');
      } finally {
        this.browserInstance = null;
      }
    }
  }
}

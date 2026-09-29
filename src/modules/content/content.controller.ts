import { Request, Response } from 'express';
import { ContentService } from './content.service';
import { PdfService } from '../../services/pdf.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS, AppError } from '../../utils';

export const createArticleController = asyncHandler(async (req: Request, res: Response) => {
  const article = await ContentService.createArticle(req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 201, 'Article created successfully', article);
});

export const getArticlesController = asyncHandler(async (req: Request, res: Response) => {
  const { articles, meta } = await ContentService.getArticles(req.query as any);
  return sendSuccess(res, 200, 'Articles list retrieved', articles, meta);
});

export const getFeaturedArticlesController = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 5;
  const articles = await ContentService.getFeaturedArticles(limit);
  return sendSuccess(res, 200, 'Featured magazine articles retrieved successfully', articles);
});

export const getTrendingArticlesController = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 5;
  const articles = await ContentService.getTrendingArticles(limit);
  return sendSuccess(res, 200, 'Trending magazine articles retrieved successfully', articles);
});

export const getMagazineCategoriesController = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await ContentService.getMagazineCategories();
  return sendSuccess(res, 200, 'Magazine categories retrieved successfully', categories);
});

export const getArticleBySlugController = asyncHandler(async (req: Request, res: Response) => {
  const article = await ContentService.getArticleBySlug(req.params.slug, req.user?.id);
  return sendSuccess(res, 200, 'Article details retrieved', article);
});

export const toggleArticleLikeController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ContentService.toggleLike(req.params.id, req.user!.id);
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(
    res,
    200,
    result.isLiked ? 'Article liked successfully' : 'Article unliked successfully',
    result
  );
});

export const createCategoryController = asyncHandler(async (req: Request, res: Response) => {
  const category = await ContentService.createCategory(req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 201, 'Magazine category created successfully', category);
});

export const updateCategoryController = asyncHandler(async (req: Request, res: Response) => {
  const category = await ContentService.updateCategory(req.params.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 200, 'Magazine category updated successfully', category);
});

export const deleteCategoryController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ContentService.deleteCategory(req.params.id);
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 200, result.message);
});


export const downloadArticlePdfController = asyncHandler(async (req: Request, res: Response) => {
  const article = await ContentService.getArticleBySlug(req.params.slug);
  const pdfBuffer = await PdfService.generateMagazineArticlePdf(article);

  const safeSlug = (article.slug || req.params.slug || 'magazine-article').replace(/[^a-zA-Z0-9_-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.end(pdfBuffer);
});

export const publishArticleController = asyncHandler(async (req: Request, res: Response) => {
  const article = await ContentService.publishArticle(req.params.id, req.user!.id, req.user!.role);
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 200, 'Article published successfully', article);
});

export const suggestLocationsController = asyncHandler(async (req: Request, res: Response) => {
  const suggestions = await ContentService.suggestLocations(req.query.q as string);
  return sendSuccess(res, 200, 'Location suggestions retrieved', suggestions);
});

export const getPopularLocalitiesController = asyncHandler(async (req: Request, res: Response) => {
  const localities = await ContentService.getPopularLocalities(req.query.city as string);
  return sendSuccess(res, 200, 'Popular localities retrieved', localities);
});

export const getAllCitiesController = asyncHandler(async (req: Request, res: Response) => {
  const cities = await ContentService.getAllCities();
  return sendSuccess(res, 200, 'All cities retrieved', cities);
});

export const updateArticleController = asyncHandler(async (req: Request, res: Response) => {
  const article = await ContentService.updateArticle(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 200, 'Article updated successfully', article);
});

export const deleteArticleController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ContentService.deleteArticle(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.content);
  return sendSuccess(res, 200, result.message);
});

export const importPdfController = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file || (Array.isArray(req.files) ? req.files[0] : undefined);
  if (!file || !file.buffer) {
    throw new AppError('No PDF file uploaded. Please upload a valid .pdf file.', 400);
  }

  const isPdfMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';
  const hasPdfExt = file.originalname?.toLowerCase().endsWith('.pdf');
  if (!isPdfMime && !hasPdfExt) {
    throw new AppError('Uploaded file must be a valid PDF document (.pdf)', 400);
  }

  const html = await ContentService.parsePdfToHtml(file.buffer);

  return sendSuccess(
    res,
    200,
    'PDF imported and converted to HTML successfully',
    { html },
    undefined,
    { status: 'success' }
  );
});


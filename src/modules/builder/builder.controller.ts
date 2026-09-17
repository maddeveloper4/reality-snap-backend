import { Request, Response } from 'express';
import { BuilderService } from './builder.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const createBuilderController = asyncHandler(async (req: Request, res: Response) => {
  const builder = await BuilderService.createBuilder(req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 201, 'Builder profile created successfully', builder);
});

export const getBuildersController = asyncHandler(async (req: Request, res: Response) => {
  const { builders, meta } = await BuilderService.getBuilders(req.query as any);
  return sendSuccess(res, 200, 'Builders directory retrieved', builders, meta);
});

export const getBuilderByIdController = asyncHandler(async (req: Request, res: Response) => {
  const builder = await BuilderService.getBuilderById(req.params.id);
  return sendSuccess(res, 200, 'Builder profile retrieved', builder);
});

export const getProjectsByBuilderController = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const { projects, meta } = await BuilderService.getProjectsByBuilder(req.params.id, page, limit);
  return sendSuccess(res, 200, 'Builder projects retrieved', projects, meta);
});

export const getMyBuilderProfileController = asyncHandler(async (req: Request, res: Response) => {
  const builder = await BuilderService.getMyBuilderProfile(req.user!.id);
  return sendSuccess(res, 200, 'My builder profile retrieved', builder);
});

export const updateBuilderController = asyncHandler(async (req: Request, res: Response) => {
  const builder = await BuilderService.updateBuilder(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  return sendSuccess(res, 200, 'Builder profile updated successfully', builder);
});

export const deleteBuilderController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.deleteBuilder(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  return sendSuccess(res, 200, result.message);
});

export const verifyBuilderController = asyncHandler(async (req: Request, res: Response) => {
  const { isVerified = true } = req.body;
  const builder = await BuilderService.verifyBuilder(
    req.params.id,
    isVerified,
    req.user!.id
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  return sendSuccess(res, 200, `Builder verification status set to ${isVerified}`, builder);
});

export const addBuilderAwardController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.addAward(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 201, result.message, result);
});

export const removeBuilderAwardController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.removeAward(
    req.params.id,
    req.params.awardId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 200, result.message);
});

export const verifyBuilderAwardController = asyncHandler(async (req: Request, res: Response) => {
  const { isVerified = true } = req.body;
  const result = await BuilderService.verifyAward(
    req.params.id,
    req.params.awardId,
    isVerified
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 200, result.message, result);
});

export const addBuilderAccreditationController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.addAccreditation(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 201, result.message, result);
});

export const removeBuilderAccreditationController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.removeAccreditation(
    req.params.id,
    req.params.accreditationId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 200, result.message);
});

export const verifyBuilderAccreditationController = asyncHandler(async (req: Request, res: Response) => {
  const { isVerified = true } = req.body;
  const result = await BuilderService.verifyAccreditation(
    req.params.id,
    req.params.accreditationId,
    isVerified
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  await cacheInvalidateNamespace(CACHE_KEYS.builderList);
  return sendSuccess(res, 200, result.message, result);
});

export const addBuilderPortfolioItemController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.addPortfolioItem(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  return sendSuccess(res, 201, result.message, result);
});

export const updateBuilderPortfolioItemController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.updatePortfolioItem(
    req.params.id,
    req.params.portfolioId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const deleteBuilderPortfolioItemController = asyncHandler(async (req: Request, res: Response) => {
  const result = await BuilderService.deletePortfolioItem(
    req.params.id,
    req.params.portfolioId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.builderDetail);
  return sendSuccess(res, 200, result.message);
});

export const getBuilderCompletionController = asyncHandler(async (req: Request, res: Response) => {
  const builder = await BuilderService.getBuilderById(req.params.id);
  const completion = BuilderService.calculateBuilderProfileCompletion(builder);
  return sendSuccess(res, 200, 'Builder profile completion calculated', completion);
});



import { Request, Response } from 'express';
import { AdminService } from './admin.service';
import {
  sendSuccess,
  asyncHandler,
  AppError,
  sendEmail,
  getKycApprovedEmail,
  getKycRejectedEmail,
  cacheInvalidateNamespace,
  CACHE_KEYS,
  parsePaginationParams,
  buildPaginationMeta,
  buildDeterministicSort,
} from '../../utils';
import { KYCSubmission } from '../user/kyc.model';
import { User } from '../user/user.model';
import { Subscription } from '../payment/subscription.model';

export const getDashboardStatsController = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await AdminService.getDashboardStats();
  return sendSuccess(res, 200, 'Admin dashboard stats retrieved', stats);
});

export const getModerationQueueController = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const { properties, meta } = await AdminService.getModerationQueue(page, limit);
  return sendSuccess(res, 200, 'Moderation queue retrieved', properties, meta);
});

export const verifyPropertyController = asyncHandler(async (req: Request, res: Response) => {
  const { propertyId } = req.params;
  let isVerified = req.body.isVerified;
  if (isVerified === undefined && req.body.action) {
    isVerified = req.body.action === 'approve';
  }
  if (isVerified === undefined) {
    isVerified = true;
  }
  const reason = req.body.reason;
  const property = await AdminService.verifyProperty(propertyId, Boolean(isVerified), req.user!.id, reason);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Property verification updated', property);
});


export const toggleVerifyBadgeController = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const user = await AdminService.toggleVerifyBadge(userId, req.user!.id);
  return sendSuccess(res, 200, 'User verification badge toggled', user);
});

export const bulkApprovePropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const { propertyIds } = req.body;
  const result = await AdminService.bulkApproveProperties(propertyIds, req.user!.id);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, result.message);
});

export const getRevenueReportController = asyncHandler(async (_req: Request, res: Response) => {
  const report = await AdminService.getRevenueReport();
  return sendSuccess(res, 200, 'Revenue report retrieved', report);
});

export const getExportDataController = asyncHandler(async (req: Request, res: Response) => {
  const entityType = (req.query.type as string) || 'users';
  const data = await AdminService.getExportData(entityType);
  return sendSuccess(res, 200, 'Export data generated', data);
});

export const getAuditLogsController = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 20, 100);
  const action = typeof req.query.action === 'string' ? req.query.action : undefined;
  const target = typeof req.query.target === 'string' ? req.query.target : undefined;
  const userId =
    typeof req.query.userId === 'string'
      ? req.query.userId
      : typeof req.query.user === 'string'
      ? req.query.user
      : typeof req.query.adminId === 'string'
      ? req.query.adminId
      : undefined;
  const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
  const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
  const search =
    typeof req.query.search === 'string'
      ? req.query.search
      : typeof req.query.q === 'string'
      ? req.query.q
      : undefined;

  const { logs, meta } = await AdminService.getAuditLogs({
    page,
    limit,
    skip,
    action,
    target,
    userId,
    startDate,
    endDate,
    search,
  });

  return sendSuccess(res, 200, 'Audit logs retrieved', logs, meta);
});

export const listPendingKYCController = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 10, 50);
  const sort = buildDeterministicSort({ createdAt: -1 });
  const filter = { status: 'pending' };

  const [pendingKYCs, total] = await Promise.all([
    KYCSubmission.find(filter)
      .populate('user', 'name email role phone')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    KYCSubmission.countDocuments(filter),
  ]);

  const meta = buildPaginationMeta(page, limit, total);
  return sendSuccess(res, 200, 'Pending KYC submissions retrieved', pendingKYCs, meta);
});

export const approveKYCController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const kyc = await KYCSubmission.findById(id);
  if (!kyc) throw new AppError('KYC submission not found', 404);

  kyc.status = 'approved';
  kyc.verifiedBy = req.user!.id as any;
  kyc.verifiedAt = new Date();
  await kyc.save();

  const user = await User.findByIdAndUpdate(
    kyc.user,
    { isEmailVerified: true, isPhoneVerified: true },
    { new: true }
  );

  if (user && user.email) {
    const emailData = getKycApprovedEmail({
      name: user.name,
    });

    sendEmail({
      to: user.email,
      subject: emailData.subject,
      text: emailData.text,
      html: emailData.html,
    }).catch(() => {});
  }

  return sendSuccess(res, 200, 'KYC submission approved successfully', kyc);
});

export const rejectKYCController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  const kyc = await KYCSubmission.findById(id);
  if (!kyc) throw new AppError('KYC submission not found', 404);

  kyc.status = 'rejected';
  kyc.rejectionReason = reason || 'Documents invalid or unclear';
  kyc.verifiedBy = req.user!.id as any;
  kyc.verifiedAt = new Date();
  await kyc.save();

  const user = await User.findById(kyc.user);
  if (user && user.email) {
    const emailData = getKycRejectedEmail({
      name: user.name,
      reason: kyc.rejectionReason,
    });

    sendEmail({
      to: user.email,
      subject: emailData.subject,
      text: emailData.text,
      html: emailData.html,
    }).catch(() => {});
  }

  return sendSuccess(res, 200, 'KYC submission rejected', kyc);
});


export const listEntitiesController = asyncHandler(async (req: Request, res: Response) => {
  const { type } = req.params;
  const result = await AdminService.listEntities(type, req.query as any);
  return res.status(200).json({
    success: true,
    message: `${type} retrieved successfully`,
    data: result.data,
    meta: result.meta,
    pagination: result.pagination,
  });
});

export const getEntityController = asyncHandler(async (req: Request, res: Response) => {
  const { type, id } = req.params;
  const entity = await AdminService.getEntity(type, id);
  return sendSuccess(res, 200, `${type} retrieved successfully`, entity);
});

export const updateEntityController = asyncHandler(async (req: Request, res: Response) => {
  const { type, id } = req.params;
  const entity = await AdminService.updateEntity(type, id, req.body, req.user!.id);
  return sendSuccess(res, 200, `${type} updated successfully`, entity);
});

export const deleteEntityController = asyncHandler(async (req: Request, res: Response) => {
  const { type, id } = req.params;
  const result = await AdminService.deleteEntity(type, id, req.user!.id);
  return sendSuccess(res, 200, result.message);
});

export const getSubscriptionsController = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 10, 50);
  const sort = buildDeterministicSort({ endDate: -1, createdAt: -1 });

  const [subscriptions, total] = await Promise.all([
    Subscription.find()
      .populate('user', 'name email role phone avatar')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Subscription.countDocuments(),
  ]);

  const meta = buildPaginationMeta(page, limit, total);
  return sendSuccess(res, 200, 'Subscriptions retrieved successfully', subscriptions, meta);
});

export const manageBannersController = asyncHandler(async (req: Request, res: Response) => {
  return sendSuccess(res, 200, 'Banners updated successfully', req.body);
});

export const manageSEOController = asyncHandler(async (req: Request, res: Response) => {
  return sendSuccess(res, 200, 'SEO settings updated successfully', req.body);
});

// Role Management Controllers

export const listRolesController = asyncHandler(async (_req: Request, res: Response) => {
  const roles = await AdminService.listRoles();
  return sendSuccess(res, 200, 'Admin roles retrieved successfully', roles);
});

export const getRoleByIdController = asyncHandler(async (req: Request, res: Response) => {
  const role = await AdminService.getRoleById(req.params.id);
  return sendSuccess(res, 200, 'Admin role retrieved successfully', role);
});

export const createRoleController = asyncHandler(async (req: Request, res: Response) => {
  const { createAdminRoleSchema } = await import('./admin.validator');
  const validated = createAdminRoleSchema.parse(req.body);
  const role = await AdminService.createRole(validated, req.user!.id);
  return sendSuccess(res, 201, 'Admin role created successfully', role);
});

export const updateRoleController = asyncHandler(async (req: Request, res: Response) => {
  const { updateAdminRoleSchema } = await import('./admin.validator');
  const validated = updateAdminRoleSchema.parse(req.body);
  const role = await AdminService.updateRole(req.params.id, validated, req.user!.id);
  return sendSuccess(res, 200, 'Admin role updated successfully', role);
});

export const deleteRoleController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdminService.deleteRole(req.params.id, req.user!.id);
  return sendSuccess(res, 200, result.message);
});

export const assignRoleController = asyncHandler(async (req: Request, res: Response) => {
  const { assignRoleSchema } = await import('./admin.validator');
  const validated = assignRoleSchema.parse(req.body);
  const result = await AdminService.assignRoleToUser(req.params.userId, validated.roleId, req.user!.id);
  return sendSuccess(res, 200, result.message, result);
});



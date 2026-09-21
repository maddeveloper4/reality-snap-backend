import { Request, Response } from 'express';
import { asyncHandler, sendSuccess } from '../../utils';
import { RoleService } from './role.service';
import {
  createRoleSchema,
  updateRoleSchema,
  roleQuerySchema,
  assignUserRoleSchema,
} from './role.validator';

export const listRolesController = asyncHandler(async (req: Request, res: Response) => {
  const query = roleQuerySchema.parse(req.query);
  const result = await RoleService.listRoles(query);
  return sendSuccess(res, 200, 'Roles retrieved successfully', result.roles, result.pagination);
});

export const getRoleByIdController = asyncHandler(async (req: Request, res: Response) => {
  const role = await RoleService.getRoleById(req.params.id);
  return sendSuccess(res, 200, 'Role details retrieved', role);
});

export const createRoleController = asyncHandler(async (req: Request, res: Response) => {
  const validated = createRoleSchema.parse(req.body);
  const role = await RoleService.createRole(validated, req.user?.id);
  return sendSuccess(res, 201, 'Role created successfully', role);
});

export const updateRoleController = asyncHandler(async (req: Request, res: Response) => {
  const validated = updateRoleSchema.parse(req.body);
  const role = await RoleService.updateRole(req.params.id, validated, req.user?.id);
  return sendSuccess(res, 200, 'Role updated successfully', role);
});

export const deleteRoleController = asyncHandler(async (req: Request, res: Response) => {
  const result = await RoleService.deleteRole(req.params.id, req.user?.id);
  return sendSuccess(res, 200, result.message);
});

export const getPermissionsController = asyncHandler(async (_req: Request, res: Response) => {
  const metadata = RoleService.getPermissionsMetadata();
  return sendSuccess(res, 200, 'System permissions metadata retrieved', metadata);
});

export const assignUserRoleController = asyncHandler(async (req: Request, res: Response) => {
  const validated = assignUserRoleSchema.parse(req.body);
  const result = await RoleService.assignRoleToUser(
    req.params.userId,
    validated.roleId,
    req.user?.id
  );
  return sendSuccess(res, 200, result.message, result.user);
});

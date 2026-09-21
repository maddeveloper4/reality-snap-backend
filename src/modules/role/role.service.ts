import { Types } from 'mongoose';
import { Role, IRoleDocument } from './role.model';
import { User } from '../user/user.model';
import { AuditLog } from '../admin/audit-log.model';
import { AppError } from '../../utils';
import {
  PERMISSION_MODULES,
  ALL_SYSTEM_PERMISSIONS,
} from '../../constants/permissions.constant';
import { CreateRoleInput, UpdateRoleInput, RoleQueryInput } from './role.validator';

export class RoleService {
  /**
   * Retrieves all available system permissions grouped by functional module.
   */
  static getPermissionsMetadata() {
    return {
      modules: PERMISSION_MODULES,
      allPermissions: ALL_SYSTEM_PERMISSIONS,
    };
  }

  /**
   * Lists roles with optional searching and system-role filtering.
   */
  static async listRoles(query: RoleQueryInput = { page: 1, limit: 50 }) {
    const { page, limit, search, isSystem } = query;
    const filter: Record<string, any> = {};

    if (isSystem !== undefined) {
      filter.isSystem = isSystem;
    }

    if (search && search.trim()) {
      const trimmed = search.trim();
      const regex = new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { slug: regex }, { description: regex }];
    }

    const skip = (page - 1) * limit;

    const [roles, total] = await Promise.all([
      Role.find(filter)
        .sort({ isSystem: -1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Role.countDocuments(filter),
    ]);

    // Attach active user count per role
    const roleIds = roles.map((r) => r._id);
    const userCounts = await User.aggregate([
      { $match: { role: { $in: roleIds } } },
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);

    const countMap = new Map<string, number>();
    for (const uc of userCounts) {
      countMap.set(uc._id.toString(), uc.count);
    }

    const enrichedRoles = roles.map((role) => ({
      ...role,
      userCount: countMap.get(role._id.toString()) || 0,
    }));

    return {
      roles: enrichedRoles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Finds a role by its ObjectId or unique slug.
   */
  static async getRoleById(idOrSlug: string): Promise<IRoleDocument> {
    let role: IRoleDocument | null = null;

    if (Types.ObjectId.isValid(idOrSlug)) {
      role = await Role.findById(idOrSlug);
    }

    if (!role) {
      role = await Role.findOne({ slug: idOrSlug.toLowerCase().trim() });
    }

    if (!role) {
      throw new AppError(`Role '${idOrSlug}' not found`, 404);
    }

    return role;
  }

  /**
   * Creates a new custom role with granular permissions.
   */
  static async createRole(data: CreateRoleInput, creatorUserId?: string): Promise<IRoleDocument> {
    const slug = (data.slug || data.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!slug) {
      throw new AppError('Unable to generate a valid slug from role name', 400);
    }

    const existing = await Role.findOne({ slug });
    if (existing) {
      throw new AppError(`Role with slug '${slug}' already exists`, 409);
    }

    const role = await Role.create({
      name: data.name.trim(),
      slug,
      description: data.description || '',
      isSystem: false,
      permissions: data.permissions || [],
      createdBy: creatorUserId && Types.ObjectId.isValid(creatorUserId) ? new Types.ObjectId(creatorUserId) : null,
    });

    if (creatorUserId && Types.ObjectId.isValid(creatorUserId)) {
      await AuditLog.create({
        user: new Types.ObjectId(creatorUserId),
        action: 'CREATE_ROLE',
        details: { roleId: role._id, name: role.name, slug: role.slug },
      }).catch(() => {});
    }

    return role;
  }

  /**
   * Updates an existing custom role.
   */
  static async updateRole(
    idOrSlug: string,
    data: UpdateRoleInput,
    updaterUserId?: string
  ): Promise<IRoleDocument> {
    const role = await this.getRoleById(idOrSlug);

    if (data.name && data.name.trim()) {
      role.name = data.name.trim();
    }

    if (data.description !== undefined) {
      role.description = data.description.trim();
    }

    if (data.permissions) {
      role.permissions = data.permissions;
    }

    await role.save();

    if (updaterUserId && Types.ObjectId.isValid(updaterUserId)) {
      await AuditLog.create({
        user: new Types.ObjectId(updaterUserId),
        action: 'UPDATE_ROLE',
        details: { roleId: role._id, slug: role.slug, updates: Object.keys(data) },
      }).catch(() => {});
    }

    return role;
  }

  /**
   * Deletes a custom role. Protects system roles and in-use roles.
   */
  static async deleteRole(idOrSlug: string, deleterUserId?: string) {
    const role = await this.getRoleById(idOrSlug);

    if (role.isSystem) {
      throw new AppError('Default system roles cannot be deleted', 400);
    }

    // Guard: check if any users are currently assigned this role
    const assignedUserCount = await User.countDocuments({ role: role._id });
    if (assignedUserCount > 0) {
      throw new AppError(
        `Cannot delete role '${role.name}'. It is currently assigned to ${assignedUserCount} user(s). Reassign these users to another role first.`,
        400
      );
    }

    await Role.deleteOne({ _id: role._id });

    if (deleterUserId && Types.ObjectId.isValid(deleterUserId)) {
      await AuditLog.create({
        user: new Types.ObjectId(deleterUserId),
        action: 'DELETE_ROLE',
        details: { roleId: role._id, name: role.name, slug: role.slug },
      }).catch(() => {});
    }

    return { message: `Role '${role.name}' deleted successfully` };
  }

  /**
   * Assigns a role to a target user.
   */
  static async assignRoleToUser(targetUserId: string, roleIdOrSlug: string, adminUserId?: string) {
    const role = await this.getRoleById(roleIdOrSlug);

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('Target user not found', 404);
    }

    const previousRole = targetUser.role;
    targetUser.role = role._id;
    await targetUser.save();

    if (adminUserId && Types.ObjectId.isValid(adminUserId)) {
      await AuditLog.create({
        user: new Types.ObjectId(adminUserId),
        action: 'ASSIGN_ROLE',
        details: {
          targetUserId: targetUser._id,
          roleId: role._id,
          roleSlug: role.slug,
          previousRole,
        },
      }).catch(() => {});
    }

    return {
      message: `Assigned role '${role.name}' to user '${targetUser.name}'`,
      user: {
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: {
          _id: role._id,
          name: role.name,
          slug: role.slug,
        },
      },
    };
  }
}

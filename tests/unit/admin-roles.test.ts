import {
  createAdminRoleSchema,
  updateAdminRoleSchema,
  assignRoleSchema,
} from '../../src/modules/admin/admin.validator';

describe('Unit: Admin Roles & Permission Matrix Validator', () => {
  it('should validate valid admin role creation payload with default permission flags', () => {
    const payload = {
      name: 'Content Moderator',
      description: 'Role responsible for review queue and property content verification',
    };

    const parsed = createAdminRoleSchema.parse(payload);
    expect(parsed.name).toBe('Content Moderator');
    expect(parsed.description).toBe(
      'Role responsible for review queue and property content verification'
    );
  });

  it('should validate custom granular permission toggles', () => {
    const payload = {
      name: 'Finance Officer',
      permissions: {
        properties: { view: true, create: false, edit: false, delete: false, verify: false },
        users: { view: true, edit: false, ban: false, verifyBadge: false },
        kyc: { view: false, approve: false, reject: false },
        finance: { viewRevenue: true, manageSubscriptions: true },
        moderation: { reviewQueue: false, bulkApprove: false },
        content: { manageBanners: false, manageSEO: false, manageArticles: false },
        support: { viewTickets: true, replyTickets: false, escalateTickets: false },
        auditLogs: { view: true },
      },
    };

    const parsed = createAdminRoleSchema.parse(payload);
    expect(parsed.permissions?.finance.viewRevenue).toBe(true);
    expect(parsed.permissions?.finance.manageSubscriptions).toBe(true);
    expect(parsed.permissions?.moderation.bulkApprove).toBe(false);
  });

  it('should reject too short role name', () => {
    expect(() => createAdminRoleSchema.parse({ name: 'A' })).toThrow();
  });

  it('should validate update and assignment input schemas', () => {
    const updateParsed = updateAdminRoleSchema.parse({
      description: 'Updated description',
      permissions: {
        moderation: { reviewQueue: true, bulkApprove: true },
      },
    });
    expect(updateParsed.description).toBe('Updated description');

    const assignParsed = assignRoleSchema.parse({ roleId: '650000000000000000000011' });
    expect(assignParsed.roleId).toBe('650000000000000000000011');
  });
});

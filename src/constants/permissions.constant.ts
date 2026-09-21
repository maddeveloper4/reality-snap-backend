export interface IPermissionDefinition {
  key: string;
  label: string;
  description: string;
  module: string;
}

export interface IPermissionModule {
  key: string;
  label: string;
  description: string;
  permissions: IPermissionDefinition[];
}

export const PERMISSION_MODULES: IPermissionModule[] = [
  {
    key: 'system',
    label: 'System & Administration',
    description: 'Core administrative privileges across the entire platform',
    permissions: [
      {
        key: '*',
        label: 'Super Admin Access',
        description: 'Wildcard granting full unrestricted access to all capabilities and operations',
        module: 'system',
      },
    ],
  },
  {
    key: 'users',
    label: 'User Management',
    description: 'User accounts, profile verification, and ban controls',
    permissions: [
      { key: 'users:read', label: 'View Users', description: 'Search and inspect user profiles and registration data', module: 'users' },
      { key: 'users:write', label: 'Edit Users', description: 'Create and update user information', module: 'users' },
      { key: 'users:delete', label: 'Delete Users', description: 'Remove user accounts from the platform', module: 'users' },
      { key: 'users:ban', label: 'Ban/Unban Users', description: 'Suspend user accounts and modify ban reasons', module: 'users' },
      { key: 'users:verify', label: 'Verify User Badges', description: 'Grant or revoke verified seller/buyer badges', module: 'users' },
    ],
  },
  {
    key: 'roles',
    label: 'Roles & RBAC',
    description: 'Custom roles, access permissions, and role assignments',
    permissions: [
      { key: 'roles:read', label: 'View Roles', description: 'Inspect available roles and their permission matrix', module: 'roles' },
      { key: 'roles:write', label: 'Create/Edit Roles', description: 'Create custom roles and customize assigned capabilities', module: 'roles' },
      { key: 'roles:delete', label: 'Delete Roles', description: 'Delete custom non-system roles', module: 'roles' },
    ],
  },
  {
    key: 'properties',
    label: 'Properties & Listings',
    description: 'Residential and commercial property management',
    permissions: [
      { key: 'properties:read', label: 'View Properties', description: 'Browse active and pending property listings', module: 'properties' },
      { key: 'properties:create', label: 'Create Listings', description: 'Publish new properties to the marketplace', module: 'properties' },
      { key: 'properties:edit', label: 'Edit Listings', description: 'Update listing details, pricing, and media', module: 'properties' },
      { key: 'properties:delete', label: 'Delete Listings', description: 'Unlist or delete property entries', module: 'properties' },
      { key: 'properties:verify', label: 'Verify Properties', description: 'Approve property verification and physical inspection status', module: 'properties' },
    ],
  },
  {
    key: 'projects',
    label: 'Builder Projects',
    description: 'Mega-developments, towers, and housing society projects',
    permissions: [
      { key: 'projects:read', label: 'View Projects', description: 'Inspect builder development projects', module: 'projects' },
      { key: 'projects:create', label: 'Create Projects', description: 'Publish new builder projects and phases', module: 'projects' },
      { key: 'projects:edit', label: 'Edit Projects', description: 'Update project status, floor plans, and amenities', module: 'projects' },
      { key: 'projects:delete', label: 'Delete Projects', description: 'Remove or archive builder projects', module: 'projects' },
    ],
  },
  {
    key: 'vendors',
    label: 'Vendor Services',
    description: 'Home service professionals and vendor marketplaces',
    permissions: [
      { key: 'vendors:read', label: 'View Vendors', description: 'Inspect registered vendor services and categories', module: 'vendors' },
      { key: 'vendors:create', label: 'Create Vendor Profiles', description: 'Register service provider business accounts', module: 'vendors' },
      { key: 'vendors:edit', label: 'Edit Vendor Profiles', description: 'Update service packages, pricing, and coverage', module: 'vendors' },
      { key: 'vendors:delete', label: 'Delete Vendors', description: 'Remove vendor accounts from the marketplace', module: 'vendors' },
      { key: 'vendors:verify', label: 'Verify Vendors', description: 'Approve vendor business documentation and badges', module: 'vendors' },
    ],
  },
  {
    key: 'agents',
    label: 'Real Estate Agents',
    description: 'Brokers, certified agents, and agency teams',
    permissions: [
      { key: 'agents:read', label: 'View Agents', description: 'Browse and inspect agent profiles', module: 'agents' },
      { key: 'agents:create', label: 'Register Agents', description: 'Onboard licensed agent profiles', module: 'agents' },
      { key: 'agents:edit', label: 'Edit Agents', description: 'Modify agent tier, agency affiliation, and commission details', module: 'agents' },
      { key: 'agents:delete', label: 'Delete Agents', description: 'Remove agent profiles from the directory', module: 'agents' },
      { key: 'agents:verify', label: 'Verify Agents', description: 'Certify RERA agent licenses and accreditation', module: 'agents' },
    ],
  },
  {
    key: 'kyc',
    label: 'KYC & Identity Verification',
    description: 'Government ID verification, PAN, Aadhaar, and RERA approvals',
    permissions: [
      { key: 'kyc:read', label: 'View KYC Submissions', description: 'Review submitted identity documents', module: 'kyc' },
      { key: 'kyc:approve', label: 'Approve KYC', description: 'Approve KYC submissions and grant verified status', module: 'kyc' },
      { key: 'kyc:reject', label: 'Reject KYC', description: 'Reject invalid or illegible KYC submissions', module: 'kyc' },
    ],
  },
  {
    key: 'finance',
    label: 'Finance & Subscriptions',
    description: 'Payments, subscription tiers, invoicing, and revenue tracking',
    permissions: [
      { key: 'finance:read', label: 'View Revenue & Analytics', description: 'Inspect revenue charts, transactions, and payouts', module: 'finance' },
      { key: 'subscriptions:manage', label: 'Manage Subscriptions', description: 'Modify user plans, limits, and billing states', module: 'finance' },
    ],
  },
  {
    key: 'moderation',
    label: 'Content Moderation',
    description: 'Flagged listings, community safety, and review queues',
    permissions: [
      { key: 'moderation:read', label: 'View Moderation Queue', description: 'Inspect flagged content and user reports', module: 'moderation' },
      { key: 'moderation:approve', label: 'Approve Content', description: 'Dismiss flags and approve reported entities', module: 'moderation' },
      { key: 'moderation:reject', label: 'Reject / Remove Content', description: 'Remove offending content and issue infractions', module: 'moderation' },
    ],
  },
  {
    key: 'content',
    label: 'CMS & Editorial',
    description: 'Magazine articles, marketing banners, and SEO metadata',
    permissions: [
      { key: 'content:read', label: 'View Content', description: 'Inspect CMS articles, banners, and SEO tags', module: 'content' },
      { key: 'content:write', label: 'Publish/Edit Content', description: 'Create and update articles and marketing banners', module: 'content' },
      { key: 'content:delete', label: 'Delete Content', description: 'Remove editorial pieces and promotional banners', module: 'content' },
    ],
  },
  {
    key: 'support',
    label: 'Customer Support',
    description: 'Helpdesk tickets, SLA tracking, and user inquiries',
    permissions: [
      { key: 'support:read', label: 'View Support Tickets', description: 'Inspect assigned and unassigned customer tickets', module: 'support' },
      { key: 'support:reply', label: 'Reply to Tickets', description: 'Respond to customer support messages', module: 'support' },
      { key: 'support:escalate', label: 'Escalate Tickets', description: 'Escalate unresolved tickets to management or legal', module: 'support' },
    ],
  },
  {
    key: 'auditLogs',
    label: 'Security & Audit Logs',
    description: 'Access logging and compliance trails',
    permissions: [
      { key: 'audit_logs:read', label: 'View Audit Logs', description: 'Inspect immutable administrator action logs and security events', module: 'auditLogs' },
    ],
  },
  {
    key: 'auctions',
    label: 'Live Auctions',
    description: 'Real-time property auctions, bidding wars, and EMD deposits',
    permissions: [
      { key: 'auctions:read', label: 'View Auctions', description: 'Inspect auction details and active bid logs', module: 'auctions' },
      { key: 'auctions:create', label: 'Create Auctions', description: 'Schedule new property auctions', module: 'auctions' },
      { key: 'auctions:edit', label: 'Edit Auctions', description: 'Adjust reserve prices, auction timers, and rules', module: 'auctions' },
      { key: 'auctions:delete', label: 'Cancel / Delete Auctions', description: 'Cancel scheduled auctions and refund EMD', module: 'auctions' },
    ],
  },
  {
    key: 'leads',
    label: 'Leads & Inquiries',
    description: 'Buyer contact requests, site visit requests, and inquiries',
    permissions: [
      { key: 'leads:read', label: 'View Leads', description: 'Inspect property inquiries and customer contact requests', module: 'leads' },
      { key: 'leads:write', label: 'Manage Leads', description: 'Create, update lead status, and assign brokers', module: 'leads' },
      { key: 'leads:delete', label: 'Delete Leads', description: 'Archive or remove duplicate lead entries', module: 'leads' },
    ],
  },
];

export const ALL_SYSTEM_PERMISSIONS: string[] = PERMISSION_MODULES.flatMap((mod) =>
  mod.permissions.map((p) => p.key)
);

export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: ['*'],
  buyer: [
    'properties:read',
    'projects:read',
    'vendors:read',
    'agents:read',
    'leads:write',
    'reviews:write',
    'qa:read',
    'qa:write',
    'saved:manage',
  ],
  owner: [
    'properties:read',
    'properties:create',
    'properties:edit',
    'properties:delete',
    'projects:read',
    'vendors:read',
    'agents:read',
    'leads:read',
    'reviews:write',
    'qa:read',
    'qa:write',
  ],
  agent: [
    'properties:read',
    'properties:create',
    'properties:edit',
    'properties:delete',
    'projects:read',
    'vendors:read',
    'agents:read',
    'agents:edit',
    'leads:read',
    'leads:write',
    'reviews:write',
    'qa:read',
    'qa:write',
  ],
  builder: [
    'projects:read',
    'projects:create',
    'projects:edit',
    'projects:delete',
    'properties:read',
    'builders:edit',
    'leads:read',
    'leads:write',
    'reviews:write',
  ],
  vendor: [
    'vendors:read',
    'vendors:create',
    'vendors:edit',
    'leads:read',
    'reviews:write',
    'services:manage',
  ],
};

/**
 * Checks if a user's permissions array grants the requested permission.
 * Supports wildcard '*' and resource-level wildcard 'resource:*'.
 */
export function hasPermission(userPermissions: string[] = [], requiredPermission: string): boolean {
  if (userPermissions.includes('*')) return true;
  if (userPermissions.includes(requiredPermission)) return true;

  const [resource] = requiredPermission.split(':');
  if (resource && userPermissions.includes(`${resource}:*`)) return true;

  return false;
}

export interface PermissionDef {
  key: string;
  label: string;
  group: string;
}

export const ALL_PERMISSIONS: PermissionDef[] = [
  // Dashboard & Sewadars
  { key: 'dashboard:view', label: 'View Dashboard', group: 'Sewadars' },
  { key: 'sewadar:create', label: 'Add New Sewadar', group: 'Sewadars' },
  { key: 'sewadar:edit', label: 'Edit Sewadar & History', group: 'Sewadars' },
  { key: 'sewadar:delete', label: 'Delete History / Records', group: 'Sewadars' },
  { key: 'sewadar:export', label: 'Export to Excel', group: 'Sewadars' },

  // Baal Satsang & Bulk Import
  { key: 'baal_satsang:view', label: 'View Baal Satsang', group: 'Modules' },
  { key: 'bulk_import:access', label: 'Access Bulk Import', group: 'Modules' },

  // User Management
  { key: 'users:manage', label: 'Manage Users', group: 'Administration' },
  { key: 'roles:manage', label: 'Manage Roles & Rights', group: 'Administration' },
];

export const ALL_PERMISSION_KEYS = ALL_PERMISSIONS.map((p) => p.key);

export function hasPermission(userPermissions: string[] | undefined, required: string): boolean {
  if (!userPermissions) return false;
  return userPermissions.includes('*') || userPermissions.includes(required);
}
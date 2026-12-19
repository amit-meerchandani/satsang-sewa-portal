export interface PermissionDef {
  key: string;
  label: string;
  group: 'Bal Satsang & Bal Pathi' | 'SK / SR / Parhi / Ground Pathi' | 'Administration';
}

export const ALL_PERMISSIONS: PermissionDef[] = [
  // Module 1: Baal Satsang & Baal Pathi
  { key: 'bal_satsang:view',   label: 'View',   group: 'Bal Satsang & Bal Pathi' },
  { key: 'bal_satsang:export', label: 'Export', group: 'Bal Satsang & Bal Pathi' },
  { key: 'bal_satsang:add',    label: 'Add',    group: 'Bal Satsang & Bal Pathi' },
  { key: 'bal_satsang:edit',   label: 'Edit',   group: 'Bal Satsang & Bal Pathi' },
  { key: 'bal_satsang:delete', label: 'Delete', group: 'Bal Satsang & Bal Pathi' },

  // Module 2: Satsang Karta / Satsang Reader / Parhi / Ground Pathi
  { key: 'sewadar:view',   label: 'View',        group: 'SK / SR / Parhi / Ground Pathi' },
  { key: 'sewadar:export', label: 'Export',      group: 'SK / SR / Parhi / Ground Pathi' },
  { key: 'sewadar:add',    label: 'Add',         group: 'SK / SR / Parhi / Ground Pathi' },
  { key: 'sewadar:edit',   label: 'Edit',        group: 'SK / SR / Parhi / Ground Pathi' },
  { key: 'sewadar:delete', label: 'Delete',      group: 'SK / SR / Parhi / Ground Pathi' },
  { key: 'sewadar:import', label: 'Bulk Import', group: 'SK / SR / Parhi / Ground Pathi' },

  // Administration
  { key: 'users:manage',    label: 'Manage Users',          group: 'Administration' },
  { key: 'roles:manage',    label: 'Manage Roles & Rights', group: 'Administration' },
  { key: 'audit_logs:view', label: 'View Activity Logs',    group: 'Administration' },
];

export const ALL_PERMISSION_KEYS = ALL_PERMISSIONS.map((p) => p.key);

export function hasPermission(userPermissions: string[] | undefined, required: string): boolean {
  if (!userPermissions) return false;
  return userPermissions.includes('*') || userPermissions.includes(required);
}
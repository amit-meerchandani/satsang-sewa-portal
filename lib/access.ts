import { NextResponse } from 'next/server';
import { hasPermission } from './permissions';

export interface SessionUser {
  userId: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  dataScope: 'ALL' | 'ASSIGNED_AREA';
  assignedAreas: string[];
  permissions: string[];
}

export function getAreaFilter(session: SessionUser, areaField = 'area') {
  if (session.dataScope === 'ALL') return {};
  return {
    [areaField]: {
      in: session.assignedAreas,
    },
  };
}

export function canAccessArea(session: SessionUser, recordArea: string): boolean {
  if (session.dataScope === 'ALL') return true;
  return session.assignedAreas.includes(recordArea);
}

export function requirePermission(session: SessionUser | null, permission: string) {
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasPermission(session.permissions, permission)) {
    return NextResponse.json({ error: 'Forbidden: insufficient permissions' }, { status: 403 });
  }
  return null;
}
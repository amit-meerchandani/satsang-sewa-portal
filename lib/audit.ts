import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function logActivity(params: {
  userId: number;
  module: 'BAL_SATSANG' | 'SEWADAR' | 'USERS' | 'ROLES';
  action: 'ADD' | 'EDIT' | 'DELETE' | 'EXPORT';
  recordId?: string | number;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId,
        module: params.module,
        action: params.action,
        recordId: params.recordId !== undefined ? String(params.recordId) : null,
        details: params.details
          ? (params.details as Prisma.InputJsonValue)
          : undefined,
      },
    });
  } catch (err) {
    console.error('ActivityLog write failed:', err);
  }
}
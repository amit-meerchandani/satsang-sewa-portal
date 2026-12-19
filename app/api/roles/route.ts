import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { requirePermission } from '@/lib/access';
import { logActivity } from '@/lib/audit';
import { DataScope } from '@prisma/client';

export async function GET() {
  const session = await getSession();
  const denied = requirePermission(session, 'roles:manage');
  if (denied) return denied;

  const roles = await prisma.role.findMany({
    orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
    include: {
      _count: { select: { users: true } },
    },
  });

  return NextResponse.json({ roles });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const denied = requirePermission(session, 'roles:manage');
  if (denied) return denied;

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const description = body.description ? String(body.description).trim() : null;
    const dataScope: DataScope =
      body.dataScope === 'ALL' ? DataScope.ALL : DataScope.ASSIGNED_AREA;
    const permissions: string[] = Array.isArray(body.permissions)
      ? body.permissions.filter((p: unknown) => typeof p === 'string')
      : [];

    if (!name) {
      return NextResponse.json({ error: 'Role name is required.' }, { status: 400 });
    }

    const existing = await prisma.role.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: 'A role with this name already exists.' }, { status: 409 });
    }

    // 1. Plain single-table create (no nested `_count` / relation include in HTTP mode)
    const created = await prisma.role.create({
      data: {
        name,
        description,
        dataScope,
        permissions,
        isSystem: false,
      },
    });

    // 2. Re-fetch with `_count` in a separate read query
    const role = await prisma.role.findUnique({
      where: { id: created.id },
      include: { _count: { select: { users: true } } },
    });

    await logActivity({
      userId: session!.userId,
      module: 'ROLES',
      action: 'ADD',
      recordId: created.id,
      details: { name, dataScope, permissionCount: permissions.length },
    });

    return NextResponse.json({ role }, { status: 201 });
  } catch (err) {
    console.error('POST /api/roles error:', err);
    return NextResponse.json({ error: 'Failed to create role.' }, { status: 500 });
  }
}
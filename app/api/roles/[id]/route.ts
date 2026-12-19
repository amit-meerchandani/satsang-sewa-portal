import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { requirePermission } from '@/lib/access';
import { logActivity } from '@/lib/audit';
import { DataScope } from '@prisma/client';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  const denied = requirePermission(session, 'roles:manage');
  if (denied) return denied;

  const { id } = await context.params;
  const roleId = Number(id);
  if (Number.isNaN(roleId)) {
    return NextResponse.json({ error: 'Invalid role ID.' }, { status: 400 });
  }

  try {
    const existing = await prisma.role.findUnique({ where: { id: roleId } });
    if (!existing) {
      return NextResponse.json({ error: 'Role not found.' }, { status: 404 });
    }
    if (existing.isSystem) {
      return NextResponse.json(
        { error: 'System Admin role is locked and cannot be modified.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const name = String(body.name || existing.name).trim();
    const description =
      body.description !== undefined
        ? body.description
          ? String(body.description).trim()
          : null
        : existing.description;
    const dataScope: DataScope =
      body.dataScope === 'ALL' ? DataScope.ALL : DataScope.ASSIGNED_AREA;
    const permissions: string[] = Array.isArray(body.permissions)
      ? body.permissions.filter((p: unknown) => typeof p === 'string')
      : existing.permissions;

    // 1. Plain single-table update (no nested `_count` / relation include in HTTP mode)
    await prisma.role.update({
      where: { id: roleId },
      data: { name, description, dataScope, permissions },
    });

    // 2. Re-fetch with `_count` in a separate read query
    const updated = await prisma.role.findUnique({
      where: { id: roleId },
      include: { _count: { select: { users: true } } },
    });

    await logActivity({
      userId: session!.userId,
      module: 'ROLES',
      action: 'EDIT',
      recordId: roleId,
      details: { name, dataScope, permissionCount: permissions.length },
    });

    return NextResponse.json({ role: updated });
  } catch (err) {
    console.error('PUT /api/roles/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update role.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  const denied = requirePermission(session, 'roles:manage');
  if (denied) return denied;

  const { id } = await context.params;
  const roleId = Number(id);
  if (Number.isNaN(roleId)) {
    return NextResponse.json({ error: 'Invalid role ID.' }, { status: 400 });
  }

  try {
    const existing = await prisma.role.findUnique({
      where: { id: roleId },
      include: { _count: { select: { users: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Role not found.' }, { status: 404 });
    }
    if (existing.isSystem) {
      return NextResponse.json(
        { error: 'System Admin role is locked and cannot be deleted.' },
        { status: 403 }
      );
    }
    if (existing._count.users > 0) {
      return NextResponse.json(
        { error: `Cannot delete role: ${existing._count.users} user(s) are assigned to it.` },
        { status: 409 }
      );
    }

    await prisma.role.delete({ where: { id: roleId } });

    await logActivity({
      userId: session!.userId,
      module: 'ROLES',
      action: 'DELETE',
      recordId: roleId,
      details: { name: existing.name },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/roles/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete role.' }, { status: 500 });
  }
}
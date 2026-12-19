import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { requirePermission } from '@/lib/access';
import { logActivity } from '@/lib/audit';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  const denied = requirePermission(session, 'users:manage');
  if (denied) return denied;

  const { id } = await context.params;
  const userId = Number(id);
  if (Number.isNaN(userId)) {
    return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const body = await req.json();
    const fullName = body.fullName !== undefined ? String(body.fullName).trim() : existing.fullName;
    const email =
      body.email !== undefined
        ? body.email
          ? String(body.email).trim().toLowerCase()
          : null
        : existing.email;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive;
    const roleId = body.roleId !== undefined ? Number(body.roleId) : existing.roleId;

    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: 'Selected role not found.' }, { status: 404 });
    }

    const assignedAreas: string[] =
      role.dataScope === 'ALL'
        ? []
        : Array.isArray(body.assignedAreas)
        ? body.assignedAreas.map((a: unknown) => String(a).trim()).filter(Boolean)
        : existing.assignedAreas;

    const data: Record<string, unknown> = {
      fullName,
      email,
      isActive,
      roleId,
      assignedAreas,
    };

    if (body.password && String(body.password).trim().length > 0) {
      if (String(body.password).length < 6) {
        return NextResponse.json(
          { error: 'New password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      data.password = await bcrypt.hash(String(body.password), 10);
    }

    // 1. Plain single-table update (no nested `role` select -> no HTTP transaction)
    await prisma.user.update({
      where: { id: userId },
      data,
    });

    // 2. Re-fetch the updated user with the `role` relation
    const updated = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        isActive: true,
        assignedAreas: true,
        roleId: true,
        createdAt: true,
        role: {
          select: { id: true, name: true, dataScope: true, isSystem: true },
        },
      },
    });

    await logActivity({
      userId: session!.userId,
      module: 'USERS',
      action: 'EDIT',
      recordId: userId,
      details: {
        username: existing.username,
        roleName: role.name,
        isActive,
        passwordReset: Boolean(body.password && String(body.password).trim().length > 0),
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error('PUT /api/users/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  const denied = requirePermission(session, 'users:manage');
  if (denied) return denied;

  const { id } = await context.params;
  const userId = Number(id);
  if (Number.isNaN(userId)) {
    return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
  }

  if (session?.userId === userId) {
    return NextResponse.json(
      { error: 'You cannot delete your own active account.' },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { username: true },
    });

    await prisma.user.delete({ where: { id: userId } });

    await logActivity({
      userId: session!.userId,
      module: 'USERS',
      action: 'DELETE',
      recordId: userId,
      details: { username: existing?.username || null },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/users/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete user.' }, { status: 500 });
  }
}
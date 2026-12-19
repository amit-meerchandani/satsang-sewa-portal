import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { requirePermission } from '@/lib/access';
import { logActivity } from '@/lib/audit';

export async function GET() {
  const session = await getSession();
  const denied = requirePermission(session, 'users:manage');
  if (denied) return denied;

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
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
        select: {
          id: true,
          name: true,
          dataScope: true,
          isSystem: true,
        },
      },
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const denied = requirePermission(session, 'users:manage');
  if (denied) return denied;

  try {
    const body = await req.json();
    const username = String(body.username || '').trim().toLowerCase();
    const fullName = String(body.fullName || '').trim();
    const email = body.email ? String(body.email).trim().toLowerCase() : null;
    const password = String(body.password || '');
    const roleId = Number(body.roleId);
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const assignedAreas: string[] = Array.isArray(body.assignedAreas)
      ? body.assignedAreas.map((a: unknown) => String(a).trim()).filter(Boolean)
      : [];

    if (!username || !fullName || !password || Number.isNaN(roleId)) {
      return NextResponse.json(
        { error: 'Username, full name, password, and role are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { username } });
    if (existingUser) {
      return NextResponse.json({ error: 'Username is already taken.' }, { status: 409 });
    }

    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: 'Selected role not found.' }, { status: 404 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // 1. Plain single-table create (no nested `role` select in HTTP mode)
    const created = await prisma.user.create({
      data: {
        username,
        fullName,
        email,
        password: hashedPassword,
        isActive,
        roleId,
        assignedAreas: role.dataScope === 'ALL' ? [] : assignedAreas,
      },
      select: { id: true },
    });

    // 2. Re-fetch the created user with the `role` relation
    const user = await prisma.user.findUnique({
      where: { id: created.id },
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
      action: 'ADD',
      recordId: created.id,
      details: {
        username,
        roleName: role.name,
        dataScope: role.dataScope,
        assignedAreas: role.dataScope === 'ALL' ? [] : assignedAreas,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error('POST /api/users error:', err);
    return NextResponse.json({ error: 'Failed to create user.' }, { status: 500 });
  }
}
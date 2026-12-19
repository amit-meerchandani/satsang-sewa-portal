import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username?.trim() || !password) {
      return NextResponse.json(
        { error: 'Username and password are required.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { username: String(username).trim().toLowerCase() },
      include: { role: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Your account is deactivated. Contact System Admin.' },
        { status: 403 }
      );
    }

    const isValid = await bcrypt.compare(String(password), user.password);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
  userId: user.id,
  username: user.username,
  fullName: user.fullName,
  roleId: user.role.id,
  roleName: user.role.name,
  dataScope: user.role.dataScope,       // <-- 'ALL' | 'ASSIGNED_AREA'
  assignedAreas: user.assignedAreas,    // <-- e.g. ['Jaipur', 'Bhilwara']
  permissions: user.role.permissions,
});

    const res = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        roleName: user.role.name,
        permissions: user.role.permissions,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return res;
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    return NextResponse.json(
      { error: 'Login failed due to a server error.' },
      { status: 500 }
    );
  }
}
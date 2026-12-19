import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { requirePermission } from '@/lib/access';

export async function GET() {
  const session = await getSession();
  const denied = requirePermission(session, 'users:manage');
  if (denied) return denied;

  try {
    const rows = await prisma.sewadar.findMany({
      distinct: ['area'],
      select: { area: true },
      orderBy: { area: 'asc' },
    });

    const areas = rows
      .map((r) => (r.area || '').trim())
      .filter(Boolean);

    return NextResponse.json({ areas });
  } catch (err) {
    console.error('GET /api/areas error:', err);
    return NextResponse.json({ error: 'Failed to load areas.' }, { status: 500 });
  }
}
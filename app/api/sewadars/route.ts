import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSewadarPayload } from '@/lib/validation';
import { getSession } from '@/lib/auth';
import { canAccessArea, getAreaFilter, requirePermission, SessionUser } from '@/lib/access';
import { logActivity } from '@/lib/audit';

async function fetchSewadarsWithRetry(session: SessionUser, category: string | null) {
  const areaFilter = getAreaFilter(session, 'area');
  const where = {
    ...(category ? { category } : {}),
    ...areaFilter,
  };

  const query = {
    where: Object.keys(where).length > 0 ? where : undefined,
    include: {
      history: {
        orderBy: { dateOfApproval: 'desc' as const },
      },
    },
    orderBy: { srNo: 'desc' as const },
  };

  try {
    return await prisma.sewadar.findMany(query);
  } catch {
    // Wait 1.5s for Neon compute cold-start and retry once
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return await prisma.sewadar.findMany(query);
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const perms = Array.isArray(session.permissions) ? session.permissions : [];
    const canView =
      perms.includes('sewadar:view') ||
      perms.includes('dashboard:view') ||
      perms.includes('*');

    if (!canView) {
      return NextResponse.json(
        { error: 'Forbidden: insufficient permissions' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const sewadars = await fetchSewadarsWithRetry(session, category);

    // Ensure only valid HTTP(S) URLs are returned so legacy base64 strings don't bloat table loads
    const sanitized = sewadars.map((s) => ({
      ...s,
      photoUrl: s.photoUrl && s.photoUrl.startsWith('http') ? s.photoUrl : null,
    }));

    return NextResponse.json(sanitized);
  } catch (error: unknown) {
    console.error('GET /api/sewadars error:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch sewadars';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const denied = requirePermission(session, 'sewadar:add');
    if (denied) return denied;

    const body = await req.json();

    const validationError = validateSewadarPayload(body, { isCreate: true });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const { history, ...sewadarData } = body;

    // Enforce area-wise restriction on record creation
    if (session!.dataScope === 'ASSIGNED_AREA') {
      const targetArea = String(sewadarData.area || '').trim();
      if (!targetArea || !canAccessArea(session!, targetArea)) {
        return NextResponse.json(
          { error: 'Forbidden: you can only add records for your assigned area(s).' },
          { status: 403 }
        );
      }
    }

    // 1. Create the main Sewadar record first (single HTTP query, no implicit transaction)
    const created = await prisma.sewadar.create({
      data: {
        ...sewadarData,
        idNo: String(sewadarData.idNo).trim().toUpperCase(),
      },
    });

    // 2. Insert history records sequentially if provided
    if (Array.isArray(history) && history.length > 0) {
      await prisma.historyRecord.createMany({
        data: history.map((h: Record<string, string>) => ({
          sewadarSrNo: created.srNo,
          centre: h.centre || '',
          area: h.area || '',
          designation: h.designation || 'SK',
          status: h.status || 'Appointed',
          letterId: h.letterId || 'N/A',
          dateOfApproval: h.dateOfApproval || h.fromDate || '',
          fromDate: h.fromDate || '',
          tillDate: h.tillDate || '-',
          remarks: h.remarks || '',
        })),
      });
    }

    // 3. Log activity asynchronously (non-blocking)
    await logActivity({
      userId: session!.userId,
      module: 'SEWADAR',
      action: 'ADD',
      recordId: created.srNo,
      details: {
        idNo: created.idNo,
        area: sewadarData.area || null,
      },
    });

    // 4. Return the created record with sorted history
    const fullRecord = await prisma.sewadar.findUnique({
      where: { srNo: created.srNo },
      include: {
        history: { orderBy: { dateOfApproval: 'desc' } },
      },
    });

    return NextResponse.json(fullRecord, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/sewadars error:', error);
    const message =
      error instanceof Error && error.message.includes('Unique constraint')
        ? 'A record with this ID No. already exists.'
        : 'Failed to create sewadar';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
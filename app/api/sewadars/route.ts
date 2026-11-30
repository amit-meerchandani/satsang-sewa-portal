import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');

    const sewadars = await prisma.sewadar.findMany({
      where: category ? { category } : undefined,
      include: {
        history: {
          orderBy: { dateOfApproval: 'desc' },
        },
      },
      orderBy: { srNo: 'desc' },
    });

    return NextResponse.json(sewadars);
  } catch (error) {
    console.error('GET /api/sewadars error:', error);
    return NextResponse.json({ error: 'Failed to fetch sewadars' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { history, ...sewadarData } = body;

    const created = await prisma.sewadar.create({
      data: {
        ...sewadarData,
        idNo: String(sewadarData.idNo).trim().toUpperCase(),
        history: {
          create: Array.isArray(history)
            ? history.map((h: Record<string, string>) => ({
                centre: h.centre,
                area: h.area,
                designation: h.designation,
                status: h.status,
                letterId: h.letterId,
                dateOfApproval: h.dateOfApproval || h.fromDate,
                fromDate: h.fromDate,
                tillDate: h.tillDate,
                remarks: h.remarks,
              }))
            : [],
        },
      },
      include: { history: true },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/sewadars error:', error);
    const message =
      error instanceof Error && error.message.includes('Unique constraint')
        ? 'A record with this ID No. already exists.'
        : 'Failed to create sewadar';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { records } = await req.json();
    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ error: 'No valid records provided' }, { status: 400 });
    }

    let importedCount = 0;
    for (const item of records) {
      const { history, ...sewadarData } = item;

      // 1. Create the Sewadar record first (single HTTP query, no implicit transaction)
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

      importedCount++;
    }

    return NextResponse.json({ imported: importedCount }, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/sewadars/bulk error:', error);
    const message =
      error instanceof Error && error.message.includes('Unique constraint')
        ? 'Bulk import stopped: duplicate ID No. found.'
        : 'Bulk import failed. Check for duplicate ID Nos.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
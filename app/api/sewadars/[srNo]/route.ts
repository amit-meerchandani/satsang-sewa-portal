import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import cloudinary, { extractCloudinaryPublicId } from '@/lib/cloudinary';
import { validateSewadarPayload } from '@/lib/validation';
import { getSession } from '@/lib/auth';
import { canAccessArea, requirePermission } from '@/lib/access';
import { logActivity } from '@/lib/audit';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ srNo: string }> }
) {
  try {
    const session = await getSession();
    const denied = requirePermission(session, 'sewadar:edit');
    if (denied) return denied;

    const { srNo } = await context.params;
    const numericSrNo = Number(srNo);

    if (Number.isNaN(numericSrNo)) {
      return NextResponse.json({ error: 'Invalid Sr No.' }, { status: 400 });
    }

    // Fetch existing record to enforce area-wise access and handle Cloudinary cleanup
    const existing = await prisma.sewadar.findUnique({
      where: { srNo: numericSrNo },
      select: { srNo: true, idNo: true, area: true, photoUrl: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Sewadar record not found.' }, { status: 404 });
    }

    if (session!.dataScope === 'ASSIGNED_AREA' && !canAccessArea(session!, existing.area || '')) {
      return NextResponse.json(
        { error: 'Forbidden: you can only edit records in your assigned area(s).' },
        { status: 403 }
      );
    }

    const body = await req.json();

    const validationError = validateSewadarPayload(body, { isCreate: false });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // If changing the record's area, ensure the user also has access to the target area
    if (body.area !== undefined && session!.dataScope === 'ASSIGNED_AREA') {
      const nextArea = String(body.area || '').trim();
      if (!nextArea || !canAccessArea(session!, nextArea)) {
        return NextResponse.json(
          { error: 'Forbidden: you cannot move a record outside your assigned area(s).' },
          { status: 403 }
        );
      }
    }

    const { history } = body;

    const updateData: Record<string, unknown> = {};

    if (body.idNo !== undefined) updateData.idNo = String(body.idNo).trim().toUpperCase();
    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.satsangPoint !== undefined) updateData.satsangPoint = body.satsangPoint || '-';
    if (body.subCenter !== undefined) updateData.subCenter = body.subCenter || '-';
    if (body.centre !== undefined) updateData.centre = String(body.centre).trim();
    if (body.area !== undefined) updateData.area = String(body.area).trim();
    if (body.sewa !== undefined) {
      updateData.sewa = body.sewa;
      updateData.category = body.sewa === 'BSK' ? 'Baal Satsang' : 'Regular';
    }
    if (body.dateOfJoining !== undefined) updateData.dateOfJoining = body.dateOfJoining;
    if (body.beasId !== undefined) updateData.beasId = body.beasId;

    // Handle photo update or explicit removal (null / "")
    if (body.photoUrl !== undefined) {
      const nextPhotoUrl =
        typeof body.photoUrl === 'string' && body.photoUrl.trim() !== ''
          ? body.photoUrl.trim()
          : null;

      if (nextPhotoUrl === null) {
        const oldPublicId = extractCloudinaryPublicId(existing.photoUrl);
        if (oldPublicId) {
          await cloudinary.uploader.destroy(oldPublicId).catch(() => {});
        }
      }

      updateData.photoUrl = nextPhotoUrl;
    }

    if (body.gender !== undefined) updateData.gender = body.gender;
    if (body.dob !== undefined) updateData.dob = body.dob;
    if (body.age !== undefined) {
      updateData.age =
        body.age === '' || body.age === null || Number.isNaN(Number(body.age))
          ? null
          : Number(body.age);
    }
    if (body.fatherName !== undefined) updateData.fatherName = body.fatherName;
    if (body.motherName !== undefined) updateData.motherName = body.motherName;
    if (body.marriageStatus !== undefined) updateData.marriageStatus = body.marriageStatus;
    if (body.spouseName !== undefined) updateData.spouseName = body.spouseName;
    if (body.aadharNumber !== undefined) updateData.aadharNumber = body.aadharNumber;
    if (body.address !== undefined) updateData.address = body.address;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.initiationDate !== undefined) updateData.initiationDate = body.initiationDate;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.qualification !== undefined) updateData.qualification = body.qualification;
    if (body.profession !== undefined) updateData.profession = body.profession;
    if (body.professionDetail !== undefined) updateData.professionDetail = body.professionDetail;
    if (body.retirementDate !== undefined) updateData.retirementDate = body.retirementDate;
    if (body.remarks !== undefined) updateData.remarks = body.remarks;

    // 1. Update scalar Sewadar fields (single HTTP query, no transaction)
    await prisma.sewadar.update({
      where: { srNo: numericSrNo },
      data: updateData,
    });

    // 2. Replace HistoryRecords sequentially without nested relation transactions
    if (Array.isArray(history)) {
      await prisma.historyRecord.deleteMany({
        where: { sewadarSrNo: numericSrNo },
      });

      if (history.length > 0) {
        await prisma.historyRecord.createMany({
          data: history.map((h: Record<string, string>) => ({
            sewadarSrNo: numericSrNo,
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
    }

    // 3. Log activity
    await logActivity({
      userId: session!.userId,
      module: 'SEWADAR',
      action: 'EDIT',
      recordId: numericSrNo,
      details: {
        idNo: (updateData.idNo as string) || existing.idNo,
        area: (updateData.area as string) || existing.area || null,
      },
    });

    // 4. Fetch and return the updated Sewadar with sorted history
    const updated = await prisma.sewadar.findUnique({
      where: { srNo: numericSrNo },
      include: {
        history: { orderBy: { dateOfApproval: 'desc' } },
      },
    });

    return NextResponse.json(updated);
  } catch (error: unknown) {
    console.error('PUT /api/sewadars/[srNo] error:', error);
    const message = error instanceof Error ? error.message : 'Failed to update sewadar';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ srNo: string }> }
) {
  try {
    const session = await getSession();
    const denied = requirePermission(session, 'sewadar:delete');
    if (denied) return denied;

    const { srNo } = await context.params;
    const numericSrNo = Number(srNo);

    if (Number.isNaN(numericSrNo)) {
      return NextResponse.json({ error: 'Invalid Sr No.' }, { status: 400 });
    }

    const existing = await prisma.sewadar.findUnique({
      where: { srNo: numericSrNo },
      select: { srNo: true, idNo: true, area: true, photoUrl: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Sewadar record not found.' }, { status: 404 });
    }

    if (session!.dataScope === 'ASSIGNED_AREA' && !canAccessArea(session!, existing.area || '')) {
      return NextResponse.json(
        { error: 'Forbidden: you can only delete records in your assigned area(s).' },
        { status: 403 }
      );
    }

    // 1. Delete associated Cloudinary photo if present
    const oldPublicId = extractCloudinaryPublicId(existing.photoUrl);
    if (oldPublicId) {
      await cloudinary.uploader.destroy(oldPublicId).catch(() => {});
    }

    // 2. Delete HistoryRecords and Sewadar sequentially (no HTTP transactions)
    await prisma.historyRecord.deleteMany({
      where: { sewadarSrNo: numericSrNo },
    });
    await prisma.sewadar.delete({
      where: { srNo: numericSrNo },
    });

    // 3. Log activity
    await logActivity({
      userId: session!.userId,
      module: 'SEWADAR',
      action: 'DELETE',
      recordId: numericSrNo,
      details: {
        idNo: existing.idNo,
        area: existing.area || null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('DELETE /api/sewadars/[srNo] error:', error);
    const message = error instanceof Error ? error.message : 'Failed to delete sewadar';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
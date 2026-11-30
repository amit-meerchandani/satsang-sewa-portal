import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ srNo: string }> }
) {
  try {
    const { srNo } = await context.params;
    const numericSrNo = Number(srNo);

    if (Number.isNaN(numericSrNo)) {
      return NextResponse.json({ error: 'Invalid Sr No.' }, { status: 400 });
    }

    const body = await req.json();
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
    if (body.photoUrl !== undefined) updateData.photoUrl = body.photoUrl;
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

    const historyPayload = Array.isArray(history)
      ? {
          history: {
            deleteMany: {},
            create: history.map((h: Record<string, string>) => ({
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
          },
        }
      : {};

    const updated = await prisma.sewadar.update({
      where: { srNo: numericSrNo },
      data: {
        ...updateData,
        ...historyPayload,
      },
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
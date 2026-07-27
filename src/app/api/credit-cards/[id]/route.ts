import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { name, brand, totalLimit, closingDay, dueDay, color } = body;

    const existingCard = await prisma.creditCard.findUnique({
      where: { id },
    });

    if (!existingCard) {
      return NextResponse.json({ error: 'Cartão não encontrado' }, { status: 404 });
    }

    const updatedCard = await prisma.creditCard.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingCard.name,
        brand: brand !== undefined ? brand : existingCard.brand,
        totalLimit: totalLimit !== undefined ? parseFloat(totalLimit) : existingCard.totalLimit,
        closingDay: closingDay !== undefined ? parseInt(closingDay) : existingCard.closingDay,
        dueDay: dueDay !== undefined ? parseInt(dueDay) : existingCard.dueDay,
        color: color !== undefined ? color : existingCard.color,
      },
    });

    return NextResponse.json(updatedCard);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const archivedCard = await prisma.creditCard.update({
      where: { id },
      data: { isArchived: true },
    });

    return NextResponse.json({ message: 'Cartão removido com sucesso', card: archivedCard });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

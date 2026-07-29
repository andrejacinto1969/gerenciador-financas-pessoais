import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { InvestmentCalculator } from '@/core/domain-services/InvestmentCalculator';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { tickerName, assetType, institution, currentPrice } = body;

    const existing = await prisma.investment.findUnique({
      where: { id },
      include: { orders: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Investimento não encontrado' }, { status: 404 });
    }

    const updatedCurrentPrice = currentPrice !== undefined ? parseFloat(currentPrice) : existing.currentPrice;

    // Recalculate position based on existing orders
    const pos = InvestmentCalculator.recalculatePositionFromTransactions(existing.orders);

    const updated = await prisma.investment.update({
      where: { id },
      data: {
        tickerName: tickerName || existing.tickerName,
        assetType: assetType || existing.assetType,
        institution: institution || existing.institution,
        currentPrice: updatedCurrentPrice,
        quantity: pos.quantity,
        averagePrice: pos.averagePrice,
        totalInvested: pos.totalInvested,
      },
      include: { orders: true },
    });

    return NextResponse.json(updated);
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

    await prisma.investment.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Investimento excluído com sucesso' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

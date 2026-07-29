import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { InvestmentCalculator } from '@/core/domain-services/InvestmentCalculator';

export async function PUT(
  request: Request,
  { params }: { params: { id: string; txId: string } }
) {
  try {
    const { id, txId } = params;
    const body = await request.json();

    const {
      type,
      totalAmount,
      amount,
      fees,
      date,
      supplierOrReceiver,
      notes,
    } = body;

    const existingTx = await prisma.investmentTransaction.findUnique({
      where: { id: txId },
    });

    if (!existingTx) {
      return NextResponse.json({ error: 'Movimentação não encontrada' }, { status: 404 });
    }

    const calculatedTotal = parseFloat(totalAmount || amount || existingTx.totalAmount.toString());
    const feeVal = fees !== undefined ? parseFloat(fees) : existingTx.fees;
    const currentType = (type || existingTx.type).toUpperCase();

    const updatedTx = await prisma.investmentTransaction.update({
      where: { id: txId },
      data: {
        type: currentType,
        quantity: 1,
        pricePerUnit: calculatedTotal,
        fees: feeVal,
        totalAmount: calculatedTotal,
        date: date ? new Date(date) : existingTx.date,
        supplierOrReceiver: supplierOrReceiver !== undefined ? supplierOrReceiver : existingTx.supplierOrReceiver,
        notes: notes !== undefined ? notes : existingTx.notes,
      },
    });

    // Recalculate investment position
    const allOrders = await prisma.investmentTransaction.findMany({
      where: { investmentId: id },
    });

    const pos = InvestmentCalculator.recalculatePositionFromTransactions(allOrders);

    const updatedInvestment = await prisma.investment.update({
      where: { id },
      data: {
        quantity: 1,
        averagePrice: pos.totalInvested,
        totalInvested: pos.totalInvested,
      },
      include: {
        orders: {
          orderBy: { date: 'desc' },
        },
      },
    });

    return NextResponse.json({
      transaction: updatedTx,
      investment: updatedInvestment,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string; txId: string } }
) {
  try {
    const { id, txId } = params;

    await prisma.investmentTransaction.delete({
      where: { id: txId },
    });

    // Recalculate investment position
    const allOrders = await prisma.investmentTransaction.findMany({
      where: { investmentId: id },
    });

    const pos = InvestmentCalculator.recalculatePositionFromTransactions(allOrders);

    const updatedInvestment = await prisma.investment.update({
      where: { id },
      data: {
        quantity: 1,
        averagePrice: pos.totalInvested,
        totalInvested: pos.totalInvested,
      },
      include: {
        orders: {
          orderBy: { date: 'desc' },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Movimentação excluída com sucesso',
      investment: updatedInvestment,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { InvestmentCalculator } from '@/core/domain-services/InvestmentCalculator';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const transactions = await prisma.investmentTransaction.findMany({
      where: { investmentId: id },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json(transactions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();

    const {
      type, // BUY (Aplicação), SELL (Resgate), DIVIDEND (Rendimento / Lucro)
      totalAmount,
      amount,
      fees,
      date,
      supplierOrReceiver,
      notes,
    } = body;

    const existingInvestment = await prisma.investment.findUnique({
      where: { id },
    });

    if (!existingInvestment) {
      return NextResponse.json({ error: 'Aplicação não encontrada' }, { status: 404 });
    }

    const calculatedTotal = parseFloat(totalAmount || amount || '0');
    const feeVal = parseFloat(fees || '0');
    const currentType = (type || 'BUY').toUpperCase();

    const newTx = await prisma.investmentTransaction.create({
      data: {
        investmentId: id,
        type: currentType,
        quantity: 1,
        pricePerUnit: calculatedTotal,
        fees: feeVal,
        totalAmount: calculatedTotal,
        date: date ? new Date(date) : new Date(),
        supplierOrReceiver: supplierOrReceiver || null,
        notes: notes || null,
      },
    });

    // Recalculate investment position
    const allOrders = await prisma.investmentTransaction.findMany({
      where: { investmentId: id },
    });

    const pos = InvestmentCalculator.recalculatePositionFromTransactions(allOrders);

    // Adjust current price (saldo atual) accordingly
    let newCurrentPrice = existingInvestment.currentPrice;
    if (currentType === 'BUY') {
      newCurrentPrice += calculatedTotal;
    } else if (currentType === 'SELL') {
      newCurrentPrice = Math.max(0, newCurrentPrice - calculatedTotal);
    } else if (currentType === 'DIVIDEND') {
      newCurrentPrice += calculatedTotal;
    }

    const updatedInvestment = await prisma.investment.update({
      where: { id },
      data: {
        quantity: 1,
        averagePrice: pos.totalInvested,
        totalInvested: pos.totalInvested,
        currentPrice: Math.round(newCurrentPrice * 100) / 100,
      },
      include: {
        orders: {
          orderBy: { date: 'desc' },
        },
      },
    });

    return NextResponse.json({
      transaction: newTx,
      investment: updatedInvestment,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

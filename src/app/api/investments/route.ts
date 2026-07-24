import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { InvestmentCalculator } from '@/core/domain-services/InvestmentCalculator';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const investments = await prisma.investment.findMany({
      where: { userId: user.id },
      include: { orders: true },
      orderBy: { totalInvested: 'desc' },
    });

    let totalPortfolioInvested = 0;
    let totalPortfolioCurrentValue = 0;

    const itemsWithMetrics = investments.map(inv => {
      const metrics = InvestmentCalculator.calculateMetrics(
        inv.quantity,
        inv.averagePrice,
        inv.currentPrice
      );

      totalPortfolioInvested += metrics.totalInvested;
      totalPortfolioCurrentValue += metrics.currentMarketValue;

      return {
        ...inv,
        metrics,
      };
    });

    const overallProfitLoss = Math.round((totalPortfolioCurrentValue - totalPortfolioInvested) * 100) / 100;
    const overallReturnPercentage = totalPortfolioInvested > 0
      ? Math.round(((totalPortfolioCurrentValue - totalPortfolioInvested) / totalPortfolioInvested) * 1000) / 10
      : 0;

    return NextResponse.json({
      investments: itemsWithMetrics,
      summary: {
        totalPortfolioInvested: Math.round(totalPortfolioInvested * 100) / 100,
        totalPortfolioCurrentValue: Math.round(totalPortfolioCurrentValue * 100) / 100,
        overallProfitLoss,
        overallReturnPercentage,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tickerName, assetType, institution, quantity, averagePrice, currentPrice } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const qty = parseFloat(quantity);
    const avgP = parseFloat(averagePrice);
    const currP = parseFloat(currentPrice || averagePrice);
    const totalInv = Math.round(qty * avgP * 100) / 100;

    const investment = await prisma.investment.create({
      data: {
        userId: user.id,
        tickerName,
        assetType,
        institution,
        quantity: qty,
        averagePrice: avgP,
        currentPrice: currP,
        totalInvested: totalInv,
      },
    });

    return NextResponse.json(investment);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

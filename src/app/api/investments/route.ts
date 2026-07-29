import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { InvestmentCalculator } from '@/core/domain-services/InvestmentCalculator';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const investments = await prisma.investment.findMany({
      where: { userId: user.id },
      include: {
        orders: {
          orderBy: { date: 'desc' },
        },
      },
      orderBy: { totalInvested: 'desc' },
    });

    let totalPortfolioInvested = 0;
    let totalPortfolioCurrentValue = 0;
    let totalPortfolioDividends = 0;

    const itemsWithMetrics = investments.map(inv => {
      const position = InvestmentCalculator.recalculatePositionFromTransactions(inv.orders);
      const metrics = InvestmentCalculator.calculateMonetaryMetrics(
        position.totalInvested > 0 ? position.totalInvested : inv.totalInvested,
        inv.currentPrice > 0 ? inv.currentPrice : (position.totalInvested > 0 ? position.totalInvested : inv.totalInvested),
        position.totalDividends
      );

      totalPortfolioInvested += metrics.totalApplied;
      totalPortfolioCurrentValue += metrics.currentValue;
      totalPortfolioDividends += metrics.totalYields;

      return {
        ...inv,
        quantity: 1,
        averagePrice: metrics.totalApplied,
        totalInvested: metrics.totalApplied,
        totalDividends: metrics.totalYields,
        metrics: {
          ...metrics,
          currentMarketValue: metrics.currentValue,
          totalReturnWithDividends: metrics.totalReturnWithYields,
        },
      };
    });

    const overallProfitLoss = Math.round((totalPortfolioCurrentValue - totalPortfolioInvested) * 100) / 100;
    const totalReturnWithDividends = Math.round((overallProfitLoss + totalPortfolioDividends) * 100) / 100;
    const overallReturnPercentage = totalPortfolioInvested > 0
      ? Math.round(((totalPortfolioCurrentValue + totalPortfolioDividends - totalPortfolioInvested) / totalPortfolioInvested) * 1000) / 10
      : 0;

    return NextResponse.json({
      investments: itemsWithMetrics,
      summary: {
        totalPortfolioInvested: Math.round(totalPortfolioInvested * 100) / 100,
        totalPortfolioCurrentValue: Math.round(totalPortfolioCurrentValue * 100) / 100,
        totalPortfolioDividends: Math.round(totalPortfolioDividends * 100) / 100,
        overallProfitLoss,
        totalReturnWithDividends,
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
    const {
      tickerName, // Nome da Aplicação (ex: CDB Itaú 100% CDI)
      assetType,  // CDB, TREASURY, SAVINGS, FIXED_INCOME, FUND
      institution, // Instituição / Corretora / Banco
      totalInvested, // Valor Aplicado (R$)
      currentPrice,  // Saldo Atual (R$)
      supplierOrReceiver, // Fornecedor / Origem
      notes,
      date,
    } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const totalInv = parseFloat(totalInvested || body.averagePrice || body.quantity || '0');
    const currP = parseFloat(currentPrice || totalInvested || body.averagePrice || '0');

    const investment = await prisma.investment.create({
      data: {
        userId: user.id,
        tickerName,
        assetType: assetType || 'CDB',
        institution,
        quantity: 1,
        averagePrice: totalInv,
        currentPrice: currP,
        totalInvested: totalInv,
        orders: totalInv > 0 ? {
          create: {
            type: 'BUY',
            quantity: 1,
            pricePerUnit: totalInv,
            fees: 0,
            totalAmount: totalInv,
            date: date ? new Date(date) : new Date(),
            supplierOrReceiver: supplierOrReceiver || institution || null,
            notes: notes || 'Aplicação Inicial',
          },
        } : undefined,
      },
      include: {
        orders: true,
      },
    });

    return NextResponse.json(investment);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

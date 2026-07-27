import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CreditCardManager } from '@/core/domain-services/CreditCardManager';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const cards = await prisma.creditCard.findMany({
      where: { userId: user.id, isArchived: false },
      include: {
        invoices: {
          orderBy: { dueDate: 'desc' },
          take: 6,
        },
        transactions: {
          where: { status: 'PENDING' },
          include: { category: true },
          orderBy: { date: 'desc' },
        },
      },
    });

    const cardsWithMetrics = cards.map(card => {
      const { startDate, endDate } = CreditCardManager.getInvoiceCycle(card.closingDay);

      // Calcular despesas do ciclo atual (intervalo de 1 mês entre o fechamento)
      const currentCycleTransactions = card.transactions.filter(tx => {
        const txDate = new Date(tx.date);
        return txDate >= startDate && txDate <= endDate;
      });

      const currentCycleSpent = currentCycleTransactions.reduce((acc, tx) => acc + tx.amount, 0);
      const unpaidTotal = card.transactions.reduce((acc, tx) => acc + tx.amount, 0);
      const { limitUsed, limitAvailable } = CreditCardManager.calculateCardLimit(card.totalLimit, unpaidTotal);

      // Fatura não paga (aberta)
      const unpaidInvoice = card.invoices.find(inv => inv.status !== 'PAID') || null;

      return {
        ...card,
        unpaidInvoice,
        currentCycleSpent: Math.round(currentCycleSpent * 100) / 100,
        currentCycleStart: startDate.toISOString(),
        currentCycleEnd: endDate.toISOString(),
        limitUsed,
        limitAvailable,
        usagePercentage: Math.round((limitUsed / card.totalLimit) * 1000) / 10,
      };
    });

    return NextResponse.json(cardsWithMetrics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, brand, totalLimit, closingDay, dueDay, color } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const card = await prisma.creditCard.create({
      data: {
        userId: user.id,
        name,
        brand,
        totalLimit: parseFloat(totalLimit),
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
        color: color || '#8B5CF6',
      },
    });

    return NextResponse.json(card);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

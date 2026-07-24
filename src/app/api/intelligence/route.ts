import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FinanceCalculator } from '@/core/domain-services/FinanceCalculator';
import { CreditCardManager } from '@/core/domain-services/CreditCardManager';
import { IntelligenceEngine } from '@/core/domain-services/IntelligenceEngine';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const accounts = await prisma.account.findMany({ where: { userId: user.id } });
    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { category: true },
    });
    const cards = await prisma.creditCard.findMany({
      where: { userId: user.id },
      include: { transactions: { where: { status: 'PENDING' } } },
    });

    const currentBalance = FinanceCalculator.calculateCurrentBalance(accounts, transactions);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const monthTxs = transactions.filter(t => new Date(t.date) >= startOfMonth && new Date(t.date) <= endOfMonth);
    const monthlyIncome = monthTxs.filter(t => t.type === 'INCOME').reduce((acc, t) => acc + t.amount, 0);
    const monthlyExpense = monthTxs.filter(t => t.type === 'EXPENSE').reduce((acc, t) => acc + t.amount, 0);
    const { savingsRatePercent } = FinanceCalculator.calculateSavingsRate(monthlyIncome, monthlyExpense);

    // Gastos por categoria
    const catMap: Record<string, number> = {};
    monthTxs.filter(t => t.type === 'EXPENSE').forEach(t => {
      catMap[t.category.name] = (catMap[t.category.name] || 0) + t.amount;
    });

    const topExpenseCategories = Object.entries(catMap)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    // Uso de Cartão
    let totalLimit = 0;
    let totalUsed = 0;
    cards.forEach(c => {
      totalLimit += c.totalLimit;
      const unpaid = c.transactions.reduce((acc, t) => acc + t.amount, 0);
      const { limitUsed } = CreditCardManager.calculateCardLimit(c.totalLimit, unpaid);
      totalUsed += limitUsed;
    });

    const creditCardUsagePercent = totalLimit > 0 ? (totalUsed / totalLimit) * 100 : 0;

    const diagnostics = IntelligenceEngine.diagnoseFinancialHealth({
      monthlyIncome,
      monthlyExpense,
      savingsRatePercent,
      topExpenseCategories,
      creditCardUsagePercent,
      currentBalance,
    });

    const projections = IntelligenceEngine.projectFutureBalances(
      currentBalance,
      monthlyIncome || 12000,
      monthlyExpense || 4500,
      6
    );

    return NextResponse.json({
      diagnostics,
      projections,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

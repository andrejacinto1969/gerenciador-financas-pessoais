import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FinanceCalculator } from '@/core/domain-services/FinanceCalculator';
import { InvestmentCalculator } from '@/core/domain-services/InvestmentCalculator';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const accounts = await prisma.account.findMany({ where: { userId: user.id } });
    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { category: true },
    });
    const investments = await prisma.investment.findMany({ where: { userId: user.id } });

    // Saldo Atual
    const currentBalance = FinanceCalculator.calculateCurrentBalance(accounts, transactions);

    // Mês Atual
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const monthTxs = transactions.filter(t => {
      const d = new Date(t.date);
      return d >= startOfMonth && d <= endOfMonth;
    });

    const isInvestmentTx = (t: any) =>
      t.type === 'INVESTMENT' || t.category?.name === 'Investimento Aporte';

    const monthlyIncome = monthTxs
      .filter(t => t.type === 'INCOME' && t.status === 'PAID')
      .reduce((acc, t) => acc + t.amount, 0);

    const monthlyExpense = monthTxs
      .filter(t => t.type === 'EXPENSE' && !isInvestmentTx(t) && t.status === 'PAID')
      .reduce((acc, t) => acc + t.amount, 0);

    const monthlyInvestments = monthTxs
      .filter(t => isInvestmentTx(t) && t.status === 'PAID')
      .reduce((acc, t) => acc + t.amount, 0);

    const { netSavings, savingsRatePercent } = FinanceCalculator.calculateSavingsRate(monthlyIncome, monthlyExpense);
    const projectedBalance = FinanceCalculator.calculateProjectedBalance(currentBalance, transactions, endOfMonth);

    // Patrimônio Total Consolidado
    const totalInvestmentsValue = investments.reduce((acc, inv) => acc + (inv.quantity * inv.currentPrice), 0);
    const netWorth = InvestmentCalculator.calculateNetWorth(currentBalance, totalInvestmentsValue);

    // Gastos por Categoria (Donut Chart - Exclui Investimentos)
    const categoryTotals: Record<string, { name: string; color: string; value: number }> = {};
    monthTxs
      .filter(t => t.type === 'EXPENSE' && !isInvestmentTx(t))
      .forEach(t => {
        const catName = t.category.name;
        const catColor = t.category.color;
        if (!categoryTotals[catName]) {
          categoryTotals[catName] = { name: catName, color: catColor, value: 0 };
        }
        categoryTotals[catName].value += t.amount;
      });

    const categoryBreakdown = Object.values(categoryTotals).sort((a, b) => b.value - a.value);

    // Próximos Vencimentos (Próximos 7 dias ou pendentes)
    const upcomingBills = transactions
      .filter(t => t.status === 'PENDING' && t.type === 'EXPENSE' && !isInvestmentTx(t))
      .slice(0, 5);

    // Evolução Mensal do Fluxo de Caixa (Últimos 6 Meses)
    const cashFlowHistory = [];
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    for (let i = 5; i >= 0; i--) {
      const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);

      const mIncomes = transactions
        .filter(t => t.type === 'INCOME' && new Date(t.date) >= mDate && new Date(t.date) <= mEnd)
        .reduce((acc, t) => acc + t.amount, 0);

      const mExpenses = transactions
        .filter(t => t.type === 'EXPENSE' && !isInvestmentTx(t) && new Date(t.date) >= mDate && new Date(t.date) <= mEnd)
        .reduce((acc, t) => acc + t.amount, 0);

      cashFlowHistory.push({
        month: `${monthNames[mDate.getMonth()]}/${mDate.getFullYear().toString().substring(2)}`,
        receitas: mIncomes,
        despesas: mExpenses,
        economia: mIncomes - mExpenses,
      });
    }

    return NextResponse.json({
      kpis: {
        currentBalance,
        monthlyIncome,
        monthlyExpense,
        monthlyInvestments,
        netSavings,
        savingsRatePercent,
        projectedBalance,
        netWorth,
        totalInvestmentsValue,
      },
      categoryBreakdown,
      cashFlowHistory,
      upcomingBills,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

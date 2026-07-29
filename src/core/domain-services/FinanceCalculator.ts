export interface AccountData {
  id: string;
  name: string;
  initialBalance: number;
  currentBalance: number;
}

export interface TransactionData {
  id: string;
  type: string; // INCOME, EXPENSE
  amount: number;
  status: string; // PENDING, PAID, CANCELLED
  date: Date | string;
  accountId?: string | null;
}

export class FinanceCalculator {
  /**
   * RN01 - Saldo Atual Consolidado
   * Saldo Atual = Saldo Inicial + Receitas Recebidas - Despesas Pagas
   */
  static calculateCurrentBalance(accounts: AccountData[], transactions: TransactionData[]): number {
    const initialTotal = accounts.reduce((acc, curr) => acc + curr.initialBalance, 0);

    const netPaidTransactions = transactions.reduce((acc, tx) => {
      if (tx.status !== 'PAID') return acc;
      if (tx.type === 'INCOME') return acc + tx.amount;
      if (tx.type === 'EXPENSE' || tx.type === 'INVESTMENT') return acc - tx.amount;
      return acc;
    }, 0);

    return Math.round((initialTotal + netPaidTransactions) * 100) / 100;
  }

  /**
   * RN02 - Saldo Projetado (considera lançamentos pendentes até o final do mês corrente)
   */
  static calculateProjectedBalance(currentBalance: number, transactions: TransactionData[], endOfMonth: Date): number {
    const pendingTransactions = transactions.filter(tx => {
      if (tx.status !== 'PENDING') return false;
      const txDate = new Date(tx.date);
      return txDate <= endOfMonth;
    });

    const netPending = pendingTransactions.reduce((acc, tx) => {
      if (tx.type === 'INCOME') return acc + tx.amount;
      if (tx.type === 'EXPENSE' || tx.type === 'INVESTMENT') return acc - tx.amount;
      return acc;
    }, 0);

    return Math.round((currentBalance + netPending) * 100) / 100;
  }

  /**
   * RN03 - Taxa de Poupança / Economia (%)
   */
  static calculateSavingsRate(totalIncome: number, totalExpense: number): { netSavings: number; savingsRatePercent: number } {
    const netSavings = Math.round((totalIncome - totalExpense) * 100) / 100;
    if (totalIncome <= 0) {
      return { netSavings, savingsRatePercent: 0 };
    }
    const savingsRatePercent = Math.round(((netSavings / totalIncome) * 100) * 10) / 10;
    return { netSavings, savingsRatePercent };
  }
}

export interface IntelligenceDiagnostic {
  type: 'WARNING' | 'OPPORTUNITY' | 'ALERT' | 'INFO';
  title: string;
  message: string;
  actionableTip: string;
}

export class IntelligenceEngine {
  /**
   * Diagnóstico Automático de Saúde Financeira e Padrões de Gastos
   */
  static diagnoseFinancialHealth(params: {
    monthlyIncome: number;
    monthlyExpense: number;
    savingsRatePercent: number;
    topExpenseCategories: Array<{ category: string; amount: number }>;
    creditCardUsagePercent: number;
    currentBalance: number;
  }): IntelligenceDiagnostic[] {
    const diagnostics: IntelligenceDiagnostic[] = [];

    // 1. Diagnóstico de Taxa de Poupança
    if (params.savingsRatePercent < 10) {
      diagnostics.push({
        type: 'WARNING',
        title: 'Taxa de Poupança Baixa',
        message: `Sua taxa de economia atual é de apenas ${params.savingsRatePercent}%. O recomendado por especialistas é poupar no mínimo 20% da sua receita mensal.`,
        actionableTip: 'Revise gastos com lazer e assinaturas recorrentes para liberar margem no orçamento.',
      });
    } else if (params.savingsRatePercent >= 25) {
      diagnostics.push({
        type: 'INFO',
        title: 'Excelente Capacidade de Poupança',
        message: `Parabéns! Você está economizando ${params.savingsRatePercent}% da sua renda este mês.`,
        actionableTip: 'Considere direcionar o excedente para sua carteira de investimentos ou reserva de emergência.',
      });
    }

    // 2. Alerta de Limite de Cartão (RN14)
    if (params.creditCardUsagePercent >= 80) {
      diagnostics.push({
        type: 'ALERT',
        title: 'Limite do Cartão Comprometido',
        message: `Seus cartões de crédito estão com ${params.creditCardUsagePercent.toFixed(1)}% do limite total utilizado.`,
        actionableTip: 'Evite novos parcelamentos e priorize a quitação da fatura para evitar juros.',
      });
    }

    // 3. Detecção de Gastos Concentrados
    if (params.topExpenseCategories.length > 0) {
      const topCat = params.topExpenseCategories[0];
      const categoryShare = params.monthlyExpense > 0 ? (topCat.amount / params.monthlyExpense) * 100 : 0;
      if (categoryShare > 40) {
        diagnostics.push({
          type: 'OPPORTUNITY',
          title: `Concentração Excessiva em ${topCat.category}`,
          message: `A categoria "${topCat.category}" representa ${categoryShare.toFixed(1)}% de todas as suas despesas no mês.`,
          actionableTip: `Estipule um teto orçamentário específico para ${topCat.category}.`,
        });
      }
    }

    // 4. Projeção de Saldo Negativo
    if (params.monthlyExpense > params.monthlyIncome) {
      diagnostics.push({
        type: 'ALERT',
        title: 'Déficit Financeiro no Mês',
        message: `Suas despesas do mês superaram suas receitas em R$ ${(params.monthlyExpense - params.monthlyIncome).toFixed(2)}.`,
        actionableTip: 'Corte imediatamente gastos supérfluos para evitar a necessidade de crédito caro.',
      });
    }

    return diagnostics;
  }

  /**
   * Projeção de Saldo para os Próximos Meses (6 meses)
   */
  static projectFutureBalances(currentBalance: number, avgMonthlyIncome: number, avgMonthlyExpense: number, months: number = 6): Array<{ monthLabel: string; projectedBalance: number }> {
    const projections = [];
    let runningBalance = currentBalance;
    const netMonthly = avgMonthlyIncome - avgMonthlyExpense;

    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const now = new Date();

    for (let i = 1; i <= months; i++) {
      const futureDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
      runningBalance += netMonthly;
      projections.push({
        monthLabel: `${monthNames[futureDate.getMonth()]}/${futureDate.getFullYear().toString().substring(2)}`,
        projectedBalance: Math.round(runningBalance * 100) / 100,
      });
    }

    return projections;
  }
}

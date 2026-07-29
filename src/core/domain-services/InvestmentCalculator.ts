export interface AssetMetrics {
  totalQuantity: number;
  averagePrice: number;
  currentPrice: number;
  totalInvested: number;
  currentMarketValue: number;
  profitOrLossAmount: number;
  totalDividends: number;
  totalReturnWithDividends: number;
  returnPercentage: number;
}

export interface MonetaryApplicationMetrics {
  totalApplied: number;
  currentValue: number;
  totalYields: number;
  profitOrLossAmount: number;
  totalReturnWithYields: number;
  returnPercentage: number;
}

export interface InvestmentTransactionOrder {
  id?: string;
  type: string; // BUY (Aplicação), SELL (Resgate), DIVIDEND (Rendimento/Lucro)
  quantity?: number;
  pricePerUnit?: number;
  fees?: number;
  totalAmount: number;
  date: Date | string;
  supplierOrReceiver?: string | null;
  notes?: string | null;
}

export interface PositionCalculationResult {
  quantity: number;
  averagePrice: number;
  totalInvested: number;
  totalDividends: number;
  realizedProfitOnSales: number;
}

export class InvestmentCalculator {
  /**
   * RN07 - Preço Médio (PM) Ponderado para Aportes
   */
  static calculateNewAveragePrice(
    existingQty: number,
    existingPM: number,
    buyQty: number,
    buyPrice: number
  ): { newQty: number; newPM: number; newTotalInvested: number } {
    const newQty = existingQty + buyQty;
    if (newQty <= 0) return { newQty: 0, newPM: 0, newTotalInvested: 0 };

    const newPM = ((existingQty * existingPM) + (buyQty * buyPrice)) / newQty;
    const newTotalInvested = newQty * newPM;

    return {
      newQty,
      newPM: Math.round(newPM * 10000) / 10000,
      newTotalInvested: Math.round(newTotalInvested * 100) / 100,
    };
  }

  /**
   * Recalcula posição exclusivamente financeira (R$) a partir de todo histórico de ordens
   */
  static recalculatePositionFromTransactions(orders: InvestmentTransactionOrder[]): PositionCalculationResult {
    const sorted = [...orders].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    let totalApplied = 0;
    let totalDividends = 0;
    let realizedProfitOnSales = 0;

    for (const order of sorted) {
      const type = (order.type || '').toUpperCase();
      const orderQty = Math.max(0, Number(order.quantity) || 0);
      const orderPrice = Math.max(0, Number(order.pricePerUnit) || 0);
      const orderFees = Math.max(0, Number(order.fees) || 0);
      let amt = Number(order.totalAmount) || 0;

      if (amt === 0 && orderQty > 0 && orderPrice > 0) {
        amt = (orderQty * orderPrice) + (type === 'BUY' ? orderFees : -orderFees);
      }

      if (type === 'BUY' || type === 'ENTRADA') {
        totalApplied += amt;
      } else if (type === 'SELL' || type === 'SAIDA') {
        totalApplied = Math.max(0, totalApplied - amt);
        realizedProfitOnSales += amt;
      } else if (type === 'DIVIDEND' || type === 'LUCRO' || type === 'DIVIDENDO') {
        totalDividends += amt;
      }
    }

    const finalApplied = Math.round(totalApplied * 100) / 100;

    return {
      quantity: 1, // Mantido como 1 por compatibilidade de schema DB
      averagePrice: finalApplied,
      totalInvested: finalApplied,
      totalDividends: Math.round(totalDividends * 100) / 100,
      realizedProfitOnSales: Math.round(realizedProfitOnSales * 100) / 100,
    };
  }

  /**
   * Métricas para aplicações financeiras sem cotas (Valores Monetários em R$)
   */
  static calculateMonetaryMetrics(
    totalApplied: number,
    currentValue: number,
    totalYields: number = 0
  ): MonetaryApplicationMetrics {
    const profitOrLossAmount = Math.round((currentValue - totalApplied) * 100) / 100;
    const totalReturnWithYields = Math.round((profitOrLossAmount + totalYields) * 100) / 100;

    const returnPercentage = totalApplied > 0
      ? Math.round(((currentValue + totalYields - totalApplied) / totalApplied) * 1000) / 10
      : 0;

    return {
      totalApplied: Math.round(totalApplied * 100) / 100,
      currentValue: Math.round(currentValue * 100) / 100,
      totalYields: Math.round(totalYields * 100) / 100,
      profitOrLossAmount,
      totalReturnWithYields,
      returnPercentage,
    };
  }

  /**
   * RN08 - Rentabilidade Absoluta e Percentual
   */
  static calculateMetrics(
    quantity: number,
    averagePrice: number,
    currentPrice: number,
    totalDividends: number = 0
  ): AssetMetrics {
    const totalInvested = Math.round(quantity * averagePrice * 100) / 100;
    const currentMarketValue = Math.round(quantity * currentPrice * 100) / 100;
    const profitOrLossAmount = Math.round((currentMarketValue - totalInvested) * 100) / 100;
    const totalReturnWithDividends = Math.round((profitOrLossAmount + totalDividends) * 100) / 100;

    const returnPercentage = totalInvested > 0
      ? Math.round(((currentMarketValue - totalInvested) / totalInvested) * 1000) / 10
      : 0;

    return {
      totalQuantity: quantity,
      averagePrice,
      currentPrice,
      totalInvested,
      currentMarketValue,
      profitOrLossAmount,
      totalDividends: Math.round(totalDividends * 100) / 100,
      totalReturnWithDividends,
      returnPercentage,
    };
  }

  /**
   * RN09 - Patrimônio Total Consolidado
   */
  static calculateNetWorth(bankBalancesTotal: number, investmentsCurrentMarketValueTotal: number): number {
    return Math.round((bankBalancesTotal + investmentsCurrentMarketValueTotal) * 100) / 100;
  }
}

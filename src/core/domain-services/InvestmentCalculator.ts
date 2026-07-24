export interface AssetMetrics {
  totalQuantity: number;
  averagePrice: number;
  currentPrice: number;
  totalInvested: number;
  currentMarketValue: number;
  profitOrLossAmount: number;
  returnPercentage: number;
}

export class InvestmentCalculator {
  /**
   * RN07 - Preço Médio (PM) Ponderado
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
   * RN08 - Rentabilidade Absoluta e Percentual
   */
  static calculateMetrics(quantity: number, averagePrice: number, currentPrice: number): AssetMetrics {
    const totalInvested = Math.round(quantity * averagePrice * 100) / 100;
    const currentMarketValue = Math.round(quantity * currentPrice * 100) / 100;
    const profitOrLossAmount = Math.round((currentMarketValue - totalInvested) * 100) / 100;
    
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

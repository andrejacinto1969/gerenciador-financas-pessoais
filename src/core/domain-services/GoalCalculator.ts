export class GoalCalculator {
  /**
   * RN10 - Progresso de Meta (%)
   */
  static calculateProgress(currentAmount: number, targetAmount: number): number {
    if (targetAmount <= 0) return 0;
    const percent = (currentAmount / targetAmount) * 100;
    return Math.min(100, Math.round(percent * 10) / 10);
  }

  /**
   * RN11 - Aporte Mensal Sugerido para Atingir Objetivo no Prazo
   */
  static calculateSuggestedMonthlyDeposit(currentAmount: number, targetAmount: number, targetDate: Date): number {
    const remainingAmount = Math.max(0, targetAmount - currentAmount);
    if (remainingAmount <= 0) return 0;

    const now = new Date();
    const monthsRemaining = (targetDate.getFullYear() - now.getFullYear()) * 12 + (targetDate.getMonth() - now.getMonth());

    const validMonths = Math.max(1, monthsRemaining);
    return Math.round((remainingAmount / validMonths) * 100) / 100;
  }
}

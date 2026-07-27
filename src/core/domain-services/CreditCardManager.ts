export interface InstallmentPlan {
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: Date;
}

export class CreditCardManager {
  /**
   * RN04 - Divisão de Parcelamento com Ajuste de Resto na Parcela 1
   * Exemplo: R$ 100 em 3x -> P1: R$ 33.34, P2: R$ 33.33, P3: R$ 33.33 (Total = R$ 100.00)
   */
  static calculateInstallmentPlan(
    totalAmount: number,
    totalInstallments: number,
    purchaseDate: Date,
    closingDay: Int,
    dueDay: Int
  ): InstallmentPlan[] {
    const totalCents = Math.round(totalAmount * 100);
    const baseCentsPerInstallment = Math.floor(totalCents / totalInstallments);
    const remainderCents = totalCents - (baseCentsPerInstallment * totalInstallments);

    const plans: InstallmentPlan[] = [];
    const baseDate = new Date(purchaseDate);

    // Ajuste de virada de fatura se a compra foi feita após o dia de fechamento
    let targetMonthOffset = 0;
    if (baseDate.getDate() >= closingDay) {
      targetMonthOffset = 1;
    }

    for (let i = 1; i <= totalInstallments; i++) {
      const centsForThisInstallment = i === 1 ? baseCentsPerInstallment + remainderCents : baseCentsPerInstallment;
      const installmentAmount = centsForThisInstallment / 100;

      const dueDate = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth() + targetMonthOffset + (i - 1),
        dueDay
      );

      plans.push({
        installmentNumber: i,
        totalInstallments,
        amount: installmentAmount,
        dueDate,
      });
    }

    return plans;
  }

  /**
   * RN05 - Limite Disponível e Utilizado
   */
  static calculateCardLimit(totalLimit: number, unpaidTransactionsTotal: number): { limitUsed: number; limitAvailable: number } {
    const limitUsed = Math.round(unpaidTransactionsTotal * 100) / 100;
    const limitAvailable = Math.max(0, Math.round((totalLimit - limitUsed) * 100) / 100);
    return { limitUsed, limitAvailable };
  }

  /**
   * Retorna o intervalo de 1 mês da fatura atual baseado no dia de fechamento
   */
  static getInvoiceCycle(closingDay: number, refDate: Date = new Date()) {
    const year = refDate.getFullYear();
    const month = refDate.getMonth();
    const day = refDate.getDate();

    let startDate: Date;
    let endDate: Date;

    if (day >= closingDay) {
      startDate = new Date(year, month, closingDay, 0, 0, 0, 0);
      endDate = new Date(year, month + 1, closingDay - 1, 23, 59, 59, 999);
    } else {
      startDate = new Date(year, month - 1, closingDay, 0, 0, 0, 0);
      endDate = new Date(year, month, closingDay - 1, 23, 59, 59, 999);
    }

    return { startDate, endDate };
  }
}
type Int = number;

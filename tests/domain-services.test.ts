import test from 'node:test';
import assert from 'node:assert/strict';

import { FinanceCalculator } from '../src/core/domain-services/FinanceCalculator.js';
import { CreditCardManager } from '../src/core/domain-services/CreditCardManager.js';
import { InvestmentCalculator } from '../src/core/domain-services/InvestmentCalculator.js';
import { GoalCalculator } from '../src/core/domain-services/GoalCalculator.js';

test('RN01 & RN02 - Cálculo de Saldo Atual e Saldo Projetado', () => {
  const accounts = [
    { id: 'acc1', name: 'Inter', initialBalance: 1000, currentBalance: 1000 },
    { id: 'acc2', name: 'Nubank', initialBalance: 500, currentBalance: 500 },
  ];

  const transactions = [
    { id: 't1', type: 'INCOME', amount: 3000, status: 'PAID', date: '2026-07-05' },
    { id: 't2', type: 'EXPENSE', amount: 1200, status: 'PAID', date: '2026-07-10' },
    { id: 't3', type: 'EXPENSE', amount: 400, status: 'PENDING', date: '2026-07-28' }, // Pendente no mês
  ];

  const currentBalance = FinanceCalculator.calculateCurrentBalance(accounts, transactions);
  // Initial (1500) + Paid Income (3000) - Paid Expense (1200) = 3300
  assert.equal(currentBalance, 3300);

  const projectedBalance = FinanceCalculator.calculateProjectedBalance(
    currentBalance,
    transactions,
    new Date(2026, 6, 31)
  );
  // Current (3300) - Pending Expense (400) = 2900
  assert.equal(projectedBalance, 2900);
});

test('RN03 - Cálculo de Taxa de Poupança (%)', () => {
  const { netSavings, savingsRatePercent } = FinanceCalculator.calculateSavingsRate(10000, 3000);
  assert.equal(netSavings, 7000);
  assert.equal(savingsRatePercent, 70); // 70% de poupança
});

test('RN04 - Divisão de Parcelamento de Cartão com Centavos na Parcela 1', () => {
  const purchaseDate = new Date(2026, 6, 10); // 10 de Julho
  const plans = CreditCardManager.calculateInstallmentPlan(100.0, 3, purchaseDate, 25, 5);

  assert.equal(plans.length, 3);
  // Total R$ 100 em 3x -> P1: 33.34, P2: 33.33, P3: 33.33
  assert.equal(plans[0].amount, 33.34);
  assert.equal(plans[1].amount, 33.33);
  assert.equal(plans[2].amount, 33.33);

  const sumTotal = plans.reduce((acc, p) => acc + p.amount, 0);
  assert.equal(Math.round(sumTotal * 100) / 100, 100.0);
});

test('RN05 - Limite Utilizado e Disponível de Cartão', () => {
  const { limitUsed, limitAvailable } = CreditCardManager.calculateCardLimit(10000, 3500);
  assert.equal(limitUsed, 3500);
  assert.equal(limitAvailable, 6500);
});

test('RN07 & RN08 - Preço Médio e Rentabilidade de Investimentos', () => {
  // Comprar 10 ações a R$ 20 (PM = 20)
  // Depois comprar +10 ações a R$ 30 (PM ponderado = 25)
  const { newQty, newPM } = InvestmentCalculator.calculateNewAveragePrice(10, 20, 10, 30);
  assert.equal(newQty, 20);
  assert.equal(newPM, 25);

  // Cotação atual a R$ 30 por ação
  const metrics = InvestmentCalculator.calculateMetrics(newQty, newPM, 30);
  assert.equal(metrics.totalInvested, 500);
  assert.equal(metrics.currentMarketValue, 600);
  assert.equal(metrics.profitOrLossAmount, 100);
  assert.equal(metrics.returnPercentage, 20.0); // +20%
});

test('Recálculo de movimentações financeiras de investimento em R$ (Aplicações, Resgates e Rendimentos)', () => {
  const transactions = [
    { type: 'BUY', totalAmount: 1000, date: '2026-01-01', supplierOrReceiver: 'XP Investimentos' },
    { type: 'BUY', totalAmount: 500, date: '2026-02-01', supplierOrReceiver: 'XP Investimentos' },
    { type: 'DIVIDEND', totalAmount: 50, date: '2026-03-01', supplierOrReceiver: 'Conta Itaú' },
    { type: 'SELL', totalAmount: 200, date: '2026-04-01', supplierOrReceiver: 'Conta Itaú' },
  ];

  const pos = InvestmentCalculator.recalculatePositionFromTransactions(transactions);
  assert.equal(pos.totalInvested, 1300); // 1000 + 500 - 200 = 1300
  assert.equal(pos.totalDividends, 50);

  const metrics = InvestmentCalculator.calculateMonetaryMetrics(pos.totalInvested, 1350, pos.totalDividends);
  assert.equal(metrics.totalApplied, 1300);
  assert.equal(metrics.currentValue, 1350);
  assert.equal(metrics.totalYields, 50);
  assert.equal(metrics.profitOrLossAmount, 50);
});

test('RN10 & RN11 - Progresso de Meta e Aporte Mensal Sugerido', () => {
  const progress = GoalCalculator.calculateProgress(15000, 30000);
  assert.equal(progress, 50.0); // 50% concluído

  // Faltam 15.000 para atingir em data futura
  const targetDate = new Date();
  targetDate.setMonth(targetDate.getMonth() + 10);

  const monthlyDeposit = GoalCalculator.calculateSuggestedMonthlyDeposit(15000, 30000, targetDate);
  assert.equal(monthlyDeposit, 1500.0); // 15.000 / 10 meses = R$ 1.500/mês
});

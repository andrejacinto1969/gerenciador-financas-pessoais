'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { CardKpi } from '@/components/ui/CardKpi';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Sparkles,
  Calendar,
  Trash2,
  PieChart as PieIcon,
  ShieldCheck,
  ArrowUpDown,
  CreditCard,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [intelligence, setIntelligence] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [analyticsRes, intelRes, txRes] = await Promise.all([
        fetch('/api/analytics').then(r => r.json()),
        fetch('/api/intelligence').then(r => r.json()),
        fetch('/api/transactions').then(r => r.json()),
      ]);

      setData(analyticsRes);
      setIntelligence(intelRes);
      setRecentTransactions(Array.isArray(txRes) ? txRes.slice(0, 7) : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleDeleteTransaction = async (id: string) => {
    if (confirm('Deseja excluir este lançamento? O saldo da conta será estornado automaticamente (RN19).')) {
      await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
      fetchDashboardData();
    }
  };

  if (loading || !data) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-slate-950">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-400">Carregando Sistema Gerenciador de Finanças...</p>
        </div>
      </div>
    );
  }

  const { kpis, categoryBreakdown, cashFlowHistory, upcomingBills } = data;

  return (
    <div className="flex-1 pb-16 bg-slate-950">
      <Header onTransactionCreated={fetchDashboardData} />

      <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
        {/* Banner Superior com Data e Título */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-100 tracking-tight">Painel de Gestão Financeira</h1>
            <p className="text-xs text-slate-400 mt-1">
              Visão consolidada de saldo, despesas por categoria, projeções e faturas.
            </p>
          </div>
          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-xs text-slate-300 shadow-sm">
            <Calendar className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold">{new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</span>
          </div>
        </div>

        {/* Insight de Inteligência Financeira IA */}
        {intelligence?.diagnostics && intelligence.diagnostics.length > 0 && (
          <div className="glass-panel p-5 rounded-2xl border-l-4 border-l-indigo-500 bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-900 shadow-xl flex items-start space-x-4">
            <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-400 shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="flex-1 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-indigo-300 text-sm flex items-center gap-2">
                  <span>Diagnóstico do Sistema</span>
                  <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded font-semibold">Motor IA</span>
                </h4>
              </div>
              <p className="text-slate-200 mt-1 font-medium">{intelligence.diagnostics[0].message}</p>
              <p className="text-slate-400 mt-1.5 italic">💡 Sugestão Prática: {intelligence.diagnostics[0].actionableTip}</p>
            </div>
          </div>
        )}

        {/* Grade 4 Cards KPI Superiores */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <CardKpi
            title="Saldo Atual Consolidado"
            value={`R$ ${kpis.currentBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            subtitle={`Projetado: R$ ${kpis.projectedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            badgeText="Em dia"
            badgeType="positive"
            icon={Wallet}
            iconBgColor="bg-indigo-500/20 text-indigo-400"
          />
          <CardKpi
            title="Receitas do Mês"
            value={`R$ ${kpis.monthlyIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            badgeText="100% Recebido"
            badgeType="positive"
            icon={TrendingUp}
            iconBgColor="bg-emerald-500/20 text-emerald-400"
          />
          <CardKpi
            title="Despesas do Mês"
            value={`R$ ${kpis.monthlyExpense.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            badgeText="Acumulado"
            badgeType="neutral"
            icon={TrendingDown}
            iconBgColor="bg-rose-500/20 text-rose-400"
          />
          <CardKpi
            title="Economia & Poupança"
            value={`R$ ${kpis.netSavings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
            subtitle={`Taxa de Poupança: ${kpis.savingsRatePercent}%`}
            badgeText={`${kpis.savingsRatePercent}% Poupança`}
            badgeType={kpis.savingsRatePercent >= 20 ? 'positive' : 'negative'}
            icon={PiggyBank}
            iconBgColor="bg-purple-500/20 text-purple-400"
          />
        </div>

        {/* Grade de Gráficos (Fluxo de Caixa 2 Cols + Gastos Categoria 1 Col) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart 1: Fluxo de Caixa Mensal */}
          <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col justify-between shadow-xl">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-slate-100 text-sm">Fluxo de Caixa Mensal</h3>
                <p className="text-xs text-slate-400">Evolução comparativa de Receitas vs. Despesas (Últimos 6 meses)</p>
              </div>
              <div className="flex items-center space-x-4 text-xs font-semibold">
                <span className="flex items-center space-x-1.5 text-emerald-400">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm" />
                  <span>Receitas</span>
                </span>
                <span className="flex items-center space-x-1.5 text-rose-400">
                  <span className="w-3 h-3 rounded-full bg-rose-500 shadow-sm" />
                  <span>Despesas</span>
                </span>
              </div>
            </div>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashFlowHistory}>
                  <defs>
                    <linearGradient id="colorReceitas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorDespesas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="receitas"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorReceitas)"
                  />
                  <Area
                    type="monotone"
                    dataKey="despesas"
                    stroke="#EF4444"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorDespesas)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Rosquinha Gastos por Categoria */}
          <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between shadow-xl">
            <div className="mb-4 pb-3 border-b border-slate-800">
              <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-indigo-400" />
                <span>Gastos por Categoria</span>
              </h3>
              <p className="text-xs text-slate-400">Distribuição percentual das saídas</p>
            </div>

            {categoryBreakdown.length > 0 ? (
              <>
                <div className="h-44 w-full my-auto">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {categoryBreakdown.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color || '#6366F1'} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2 mt-2 max-h-32 overflow-y-auto pr-1">
                  {categoryBreakdown.map((cat: any) => (
                    <div key={cat.name} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/40">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span className="text-slate-300 font-medium">{cat.name}</span>
                      </div>
                      <span className="text-slate-200 font-semibold">
                        R$ {cat.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 my-auto text-center py-8">Nenhuma despesa registrada este mês.</p>
            )}
          </div>
        </div>

        {/* Grade de Tabelas (Próximos Vencimentos 1 Col + Últimos Lançamentos 2 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Próximos Vencimentos */}
          <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-slate-100 text-sm mb-1 flex items-center gap-2 pb-3 border-b border-slate-800">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Próximas Contas a Vencer</span>
              </h3>

              {upcomingBills.length > 0 ? (
                <div className="space-y-3 mt-4">
                  {upcomingBills.map((bill: any) => (
                    <div
                      key={bill.id}
                      className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs hover:border-amber-500/30 transition-all"
                    >
                      <div>
                        <p className="font-semibold text-slate-200">{bill.description}</p>
                        <p className="text-slate-400 text-[11px] mt-0.5">
                          Vence: {new Date(bill.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <span className="font-bold text-rose-400 text-xs">
                        R$ {bill.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-4 text-center py-6">Todas as contas estão em dia!</p>
              )}
            </div>
          </div>

          {/* Tabela de Lançamentos Recentes */}
          <div className="glass-panel p-6 rounded-2xl lg:col-span-2 shadow-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                <ArrowUpDown className="w-4 h-4 text-indigo-400" />
                <span>Últimos Lançamentos</span>
              </h3>
              <a href="/transacoes" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300">
                Ver Todas →
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-semibold">Data</th>
                    <th className="pb-3 font-semibold">Descrição</th>
                    <th className="pb-3 font-semibold">Categoria</th>
                    <th className="pb-3 font-semibold text-right">Valor</th>
                    <th className="pb-3 font-semibold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentTransactions.length > 0 ? (
                    recentTransactions.map((tx: any) => (
                      <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 text-slate-400">{new Date(tx.date).toLocaleDateString('pt-BR')}</td>
                        <td className="py-3 font-medium text-slate-200">
                          {tx.description}
                          {tx.establishment && <p className="text-[10px] text-slate-500">{tx.establishment}</p>}
                        </td>
                        <td className="py-3">
                          <span
                            className="px-2.5 py-1 rounded-md text-[10px] font-bold"
                            style={{ backgroundColor: `${tx.category?.color || '#6366F1'}20`, color: tx.category?.color || '#818cf8' }}
                          >
                            {tx.category?.name || 'Geral'}
                          </span>
                        </td>
                        <td
                          className={`py-3 text-right font-bold ${
                            tx.type === 'INCOME' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {tx.type === 'INCOME' ? '+' : '-'} R${' '}
                          {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 text-center">
                          <button
                            onClick={() => handleDeleteTransaction(tx.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                            title="Excluir e estornar saldo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Nenhum lançamento recente.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect, useMemo } from 'react';
import { Header } from '@/components/layout/Header';
import {
  FileText,
  Download,
  Calendar,
  Filter,
  ArrowDownCircle,
  TrendingDown,
  DollarSign,
  Receipt,
  Award,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
} from 'lucide-react';

function getInitialDates() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  const lastDayStr = String(lastDay).padStart(2, '0');
  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${lastDayStr}`,
  };
}

export default function ReportsPage() {
  const initial = getInitialDates();

  // Filter states for Gastos do Período (Default: Todos os gastos, pagos e não pagos)
  const [startDate, setStartDate] = useState(initial.startDate);
  const [endDate, setEndDate] = useState(initial.endDate);
  const [statusFilter, setStatusFilter] = useState(''); // '' = Todos (Pagos e Não Pagos)
  const [expenses, setExpenses] = useState<any[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch Expenses by Period & Status
  useEffect(() => {
    let active = true;
    setExpensesLoading(true);
    let url = `/api/transactions?type=EXPENSE&startDate=${startDate}&endDate=${endDate}&sortBy=amount&sortOrder=desc`;
    if (statusFilter) {
      url += `&status=${statusFilter}`;
    }
    fetch(url)
      .then(r => r.json())
      .then(list => {
        if (active) {
          setExpenses(Array.isArray(list) ? list : []);
          setExpensesLoading(false);
        }
      })
      .catch(err => {
        console.error('Erro ao buscar gastos:', err);
        if (active) {
          setExpenses([]);
          setExpensesLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [startDate, endDate, statusFilter]);

  const handlePreset = (preset: 'thisMonth' | 'lastMonth' | 'last30Days' | 'thisYear') => {
    const now = new Date();
    const year = now.getFullYear();

    if (preset === 'thisMonth') {
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
      setStartDate(`${year}-${month}-01`);
      setEndDate(`${year}-${month}-${String(lastDay).padStart(2, '0')}`);
    } else if (preset === 'lastMonth') {
      const lmDate = new Date(year, now.getMonth() - 1, 1);
      const lmYear = lmDate.getFullYear();
      const lmMonth = String(lmDate.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(lmYear, lmDate.getMonth() + 1, 0).getDate();
      setStartDate(`${lmYear}-${lmMonth}-01`);
      setEndDate(`${lmYear}-${lmMonth}-${String(lastDay).padStart(2, '0')}`);
    } else if (preset === 'last30Days') {
      const past = new Date(now);
      past.setDate(now.getDate() - 30);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    } else if (preset === 'thisYear') {
      setStartDate(`${year}-01-01`);
      setEndDate(`${year}-12-31`);
    }
  };

  // Filtered & sorted expenses (highest amount to lowest, excluding "Cartão Crédito")
  const filteredAndSortedExpenses = useMemo(() => {
    let result = [...expenses];

    // Excluir "Cartão Crédito", "Assinaturas" e "Investimento Aporte" da listagem de despesas
    result = result.filter(
      tx =>
        tx.category?.name !== 'Cartão Crédito' &&
        tx.category?.name !== 'Assinaturas' &&
        tx.category?.name !== 'Investimento Aporte' &&
        tx.type !== 'INVESTMENT'
    );

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        tx =>
          tx.description?.toLowerCase().includes(q) ||
          tx.establishment?.toLowerCase().includes(q) ||
          tx.category?.name?.toLowerCase().includes(q)
      );
    }

    // Ordenar do MAIOR valor para o MENOR valor
    return result.sort((a, b) => b.amount - a.amount);
  }, [expenses, searchQuery]);

  // Total calculation for the selected interval
  const totalAmount = useMemo(() => {
    return filteredAndSortedExpenses.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  }, [filteredAndSortedExpenses]);

  const maxExpense = useMemo(() => {
    if (filteredAndSortedExpenses.length === 0) return 0;
    return filteredAndSortedExpenses[0].amount;
  }, [filteredAndSortedExpenses]);

  const avgExpense = useMemo(() => {
    if (filteredAndSortedExpenses.length === 0) return 0;
    return totalAmount / filteredAndSortedExpenses.length;
  }, [filteredAndSortedExpenses, totalAmount]);

  const handleExportCSV = () => {
    window.open('/api/reports/export?format=csv', '_blank');
  };

  const handleExportGastosCSV = () => {
    if (filteredAndSortedExpenses.length === 0) return;
    const headers = ['Posição', 'Data', 'Descrição', 'Estabelecimento', 'Categoria', 'Origem', 'Status', 'Valor (R$)'];
    const rows = filteredAndSortedExpenses.map((t, idx) => [
      idx + 1,
      new Date(t.date).toLocaleDateString('pt-BR'),
      `"${(t.description || '').replace(/"/g, '""')}"`,
      `"${(t.establishment || '').replace(/"/g, '""')}"`,
      `"${t.category?.name || 'Sem Categoria'}"`,
      `"${t.account?.name || t.creditCard?.name || 'N/A'}"`,
      t.status === 'PAID' ? 'Realizado (Pago)' : 'Pendente (Não Pago)',
      t.amount.toFixed(2),
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `gastos_periodo_${startDate}_a_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="flex-1 pb-16">
      <Header />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Relatórios Financeiros</h1>
            <p className="text-xs text-slate-400 mt-1">
              Listagem detalhada e análise de gastos por período.
            </p>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-md"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Exportar Extrato Geral (CSV)</span>
          </button>
        </div>

        {/* Gastos por Período */}
        <section className="glass-panel p-6 rounded-2xl space-y-6 border border-slate-800 relative overflow-hidden">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <TrendingDown className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <span>Gastos do Período (Pagos e Não Pagos)</span>
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 font-medium px-2 py-0.5 rounded-full">
                    Ordenado por Valor (Maior → Menor)
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Listagem completa de todos os gastos no intervalo de datas selecionado (exceto fatura de Cartão Crédito).
                </p>
              </div>
            </div>

            {filteredAndSortedExpenses.length > 0 && (
              <button
                onClick={handleExportGastosCSV}
                className="flex items-center space-x-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all self-start md:self-auto"
              >
                <Download className="w-4 h-4 text-rose-400" />
                <span>Exportar Gastos Filtrados</span>
              </button>
            )}
          </div>

          {/* Controls & Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
            {/* Start Date */}
            <div className="md:col-span-3 space-y-1">
              <label className="text-slate-400 font-medium flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                <span>Data Inicial</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* End Date */}
            <div className="md:col-span-3 space-y-1">
              <label className="text-slate-400 font-medium flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                <span>Data Final</span>
              </label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Status Filter */}
            <div className="md:col-span-3 space-y-1">
              <label className="text-slate-400 font-medium flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-indigo-400" />
                <span>Status da Despesa</span>
              </label>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="">Todos (Pagos & Não Pagos)</option>
                <option value="PAID">Apenas Realizados (Pagos)</option>
                <option value="PENDING">Apenas Não Pagos (Pendentes)</option>
              </select>
            </div>

            {/* Search filter */}
            <div className="md:col-span-3 space-y-1">
              <label className="text-slate-400 font-medium flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-indigo-400" />
                <span>Buscar Descrição</span>
              </label>
              <input
                type="text"
                placeholder="Filtrar por nome..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Quick Presets */}
            <div className="md:col-span-12 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Atalhos de Período:</span>
              <button
                type="button"
                onClick={() => handlePreset('thisMonth')}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium transition-colors border border-slate-700/60"
              >
                Mês Atual
              </button>
              <button
                type="button"
                onClick={() => handlePreset('lastMonth')}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium transition-colors border border-slate-700/60"
              >
                Mês Anterior
              </button>
              <button
                type="button"
                onClick={() => handlePreset('last30Days')}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium transition-colors border border-slate-700/60"
              >
                Últimos 30 Dias
              </button>
              <button
                type="button"
                onClick={() => handlePreset('thisYear')}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium transition-colors border border-slate-700/60"
              >
                Ano Atual
              </button>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Sum Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-900 border border-rose-500/30 flex flex-col justify-between relative overflow-hidden shadow-lg shadow-rose-950/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                  Valor Total do Intervalo
                </span>
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                  <Receipt className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-rose-400 tracking-tight">{formatCurrency(totalAmount)}</h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  Soma de {filteredAndSortedExpenses.length} gasto(s) no período
                </p>
              </div>
            </div>

            {/* Quantity Card */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Total de Lançamentos
                </span>
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                  <FileText className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-extrabold text-slate-100 tracking-tight">
                  {filteredAndSortedExpenses.length}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">Itens de despesa registrados</p>
              </div>
            </div>

            {/* Max Expense Card */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Maior Gasto</span>
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <Award className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-extrabold text-amber-400 tracking-tight">
                  {formatCurrency(maxExpense)}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">Maior valor individual</p>
              </div>
            </div>

            {/* Average Expense Card */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Média por Gasto</span>
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-extrabold text-slate-100 tracking-tight font-mono">
                  {formatCurrency(avgExpense)}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">Valor médio por lançamento</p>
              </div>
            </div>
          </div>

          {/* Table of Sorted Expenses */}
          <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60">
            <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <ArrowDownCircle className="w-4 h-4 text-rose-400" />
                <span>Listagem de Gastos (Do Maior para o Menor Valor)</span>
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Mostrando {filteredAndSortedExpenses.length} registro(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3.5 font-semibold text-center w-12">#</th>
                    <th className="p-3.5 font-semibold">Data</th>
                    <th className="p-3.5 font-semibold">Descrição / Estabelecimento</th>
                    <th className="p-3.5 font-semibold">Categoria</th>
                    <th className="p-3.5 font-semibold">Conta / Cartão</th>
                    <th className="p-3.5 font-semibold text-center">Status</th>
                    <th className="p-3.5 font-semibold text-right">Valor (R$)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {expensesLoading ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500">
                        <div className="flex justify-center items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                          <span>Carregando gastos do período...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredAndSortedExpenses.length > 0 ? (
                    filteredAndSortedExpenses.map((tx, idx) => {
                      const rank = idx + 1;
                      return (
                        <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                          {/* Rank # */}
                          <td className="p-3.5 text-center font-bold">
                            {rank === 1 ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs">
                                🥇
                              </span>
                            ) : rank === 2 ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-400/20 text-slate-300 border border-slate-400/40 text-xs">
                                🥈
                              </span>
                            ) : rank === 3 ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700/20 text-amber-400 border border-amber-700/40 text-xs">
                                🥉
                              </span>
                            ) : (
                              <span className="text-slate-500 text-[11px]">{rank}º</span>
                            )}
                          </td>

                          {/* Date */}
                          <td className="p-3.5 text-slate-400 font-medium whitespace-nowrap">
                            {new Date(tx.date).toLocaleDateString('pt-BR')}
                          </td>

                          {/* Description */}
                          <td className="p-3.5 font-semibold text-slate-200">
                            <div>{tx.description}</div>
                            {tx.establishment && (
                              <div className="text-[10px] text-slate-500 font-normal">{tx.establishment}</div>
                            )}
                          </td>

                          {/* Category */}
                          <td className="p-3.5">
                            <span
                              className="px-2.5 py-1 rounded-md text-[10px] font-semibold border inline-block"
                              style={{
                                backgroundColor: `${tx.category?.color || '#6366F1'}15`,
                                color: tx.category?.color || '#818CF8',
                                borderColor: `${tx.category?.color || '#6366F1'}30`,
                              }}
                            >
                              {tx.category?.name || 'Sem Categoria'}
                            </span>
                          </td>

                          {/* Account/Card */}
                          <td className="p-3.5 text-slate-400 whitespace-nowrap">
                            {tx.account?.name || tx.creditCard?.name || 'N/A'}
                          </td>

                          {/* Status */}
                          <td className="p-3.5 text-center whitespace-nowrap">
                            {tx.status === 'PAID' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Realizado</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                <Clock className="w-3 h-3" />
                                <span>Não Pago</span>
                              </span>
                            )}
                          </td>

                          {/* Amount */}
                          <td className="p-3.5 text-right font-black text-rose-400 text-sm whitespace-nowrap">
                            - {formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500">
                        Nenhum gasto foi encontrado para o período selecionado ({startDate} até {endDate}).
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Download, Filter, Search, Trash2, ArrowUpCircle, ArrowDownCircle, Coins } from 'lucide-react';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTransactions = async () => {
    try {
      let url = '/api/transactions?';
      if (typeFilter) url += `type=${typeFilter}&`;
      if (search) url += `search=${encodeURIComponent(search)}&`;

      const res = await fetch(url);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      const filtered = list.filter(
        (tx: any) => tx.category?.name !== 'Cartão Crédito' && tx.category?.name !== 'Assinaturas'
      );
      setTransactions(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [typeFilter, search]);

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir? O saldo associado será estornado (RN19).')) {
      await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
      fetchTransactions();
    }
  };

  const handleExportCSV = () => {
    window.open('/api/reports/export?format=csv', '_blank');
  };

  return (
    <div className="flex-1 pb-16">
      <Header onTransactionCreated={fetchTransactions} />

      <main className="p-8 space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Gerenciamento de Transações</h1>
            <p className="text-xs text-slate-400 mt-1">Histórico completo de entradas, saídas e movimentações.</p>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Exportar Extrato (CSV)</span>
          </button>
        </div>

        {/* Filters Bar */}
        <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center gap-4 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filtrar por descrição ou estabelecimento..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none"
            >
              <option value="">Todos os Tipos</option>
              <option value="INCOME">Apenas Receitas</option>
              <option value="EXPENSE">Apenas Despesas</option>
              <option value="INVESTMENT">Apenas Investimentos / Aportes</option>
            </select>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-4 font-semibold">Data</th>
                  <th className="p-4 font-semibold">Tipo</th>
                  <th className="p-4 font-semibold">Descrição</th>
                  <th className="p-4 font-semibold">Categoria</th>
                  <th className="p-4 font-semibold">Conta / Cartão</th>
                  <th className="p-4 font-semibold text-right">Valor</th>
                  <th className="p-4 font-semibold text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {transactions.length > 0 ? (
                  transactions.map(tx => {
                    const isInvestment = tx.type === 'INVESTMENT' || tx.category?.name === 'Investimento Aporte';

                    return (
                      <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4 text-slate-400">{new Date(tx.date).toLocaleDateString('pt-BR')}</td>
                        <td className="p-4">
                          {tx.type === 'INCOME' ? (
                            <span className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                              <ArrowUpCircle className="w-4 h-4" />
                              <span>Receita</span>
                            </span>
                          ) : isInvestment ? (
                            <span className="flex items-center space-x-1.5 text-cyan-400 font-semibold">
                              <Coins className="w-4 h-4" />
                              <span>Investimento</span>
                            </span>
                          ) : (
                            <span className="flex items-center space-x-1.5 text-rose-400 font-semibold">
                              <ArrowDownCircle className="w-4 h-4" />
                              <span>Despesa</span>
                            </span>
                          )}
                        </td>
                        <td className="p-4 font-medium text-slate-200">
                          {tx.description}
                          {tx.establishment && <p className="text-[10px] text-slate-500">{tx.establishment}</p>}
                        </td>
                        <td className="p-4">
                          <span
                            className="px-2 py-1 rounded text-[10px] font-semibold"
                            style={{
                              backgroundColor: `${tx.category?.color || '#6366F1'}20`,
                              color: tx.category?.color,
                            }}
                          >
                            {tx.category?.name || 'Sem categoria'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400">{tx.account?.name || tx.creditCard?.name || 'N/A'}</td>
                        <td
                          className={`p-4 text-right font-bold ${
                            tx.type === 'INCOME'
                              ? 'text-emerald-400'
                              : isInvestment
                              ? 'text-cyan-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {tx.type === 'INCOME' ? '+' : '-'} R${' '}
                          {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                          title="Excluir e estornar saldo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      Nenhum lançamento encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

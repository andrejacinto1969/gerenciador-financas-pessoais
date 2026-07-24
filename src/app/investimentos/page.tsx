'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { TrendingUp, Plus, PieChart, ShieldCheck } from 'lucide-react';

export default function InvestmentsPage() {
  const [data, setData] = useState<any>({ investments: [], summary: {} });
  const [loading, setLoading] = useState(true);

  const fetchInvestments = async () => {
    try {
      const res = await fetch('/api/investments');
      const resData = await res.json();
      setData(resData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvestments();
  }, []);

  return (
    <div className="flex-1 pb-16">
      <Header onTransactionCreated={fetchInvestments} />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Carteira de Investimentos</h1>
            <p className="text-xs text-slate-400 mt-1">Acompanhamento de Renda Fixa, Ações, FIIs e Rentabilidade.</p>
          </div>
        </div>

        {/* Portfolio Summary Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="glass-panel p-5 rounded-2xl border border-slate-800">
            <p className="text-xs text-slate-400 font-medium">Total Investido (PM)</p>
            <h3 className="text-2xl font-black text-slate-100 mt-1">
              R$ {(data.summary?.totalPortfolioInvested || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800">
            <p className="text-xs text-slate-400 font-medium">Valor de Mercado Atual</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">
              R$ {(data.summary?.totalPortfolioCurrentValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800">
            <p className="text-xs text-slate-400 font-medium">Lucro / Rentabilidade Total</p>
            <div className="flex items-center space-x-2 mt-1">
              <h3
                className={`text-2xl font-black ${
                  (data.summary?.overallProfitLoss || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                R$ {(data.summary?.overallProfitLoss || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                +{data.summary?.overallReturnPercentage || 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Assets Table */}
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800">
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Ativos da Carteira</span>
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-4 font-semibold">Ativo / Ticker</th>
                  <th className="p-4 font-semibold">Classe</th>
                  <th className="p-4 font-semibold">Instituição</th>
                  <th className="p-4 font-semibold text-right">Qtd</th>
                  <th className="p-4 font-semibold text-right">Preço Médio (PM)</th>
                  <th className="p-4 font-semibold text-right">Cotação Atual</th>
                  <th className="p-4 font-semibold text-right">Valor Atual</th>
                  <th className="p-4 font-semibold text-right">Rentabilidade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.investments && data.investments.length > 0 ? (
                  data.investments.map((inv: any) => (
                    <tr key={inv.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4 font-bold text-slate-100">{inv.tickerName}</td>
                      <td className="p-4 text-slate-400">{inv.assetType}</td>
                      <td className="p-4 text-slate-400">{inv.institution}</td>
                      <td className="p-4 text-right font-medium">{inv.quantity}</td>
                      <td className="p-4 text-right text-slate-400">
                        R$ {inv.averagePrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-right font-medium text-slate-200">
                        R$ {inv.currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-right font-bold text-slate-100">
                        R$ {inv.metrics.currentMarketValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td
                        className={`p-4 text-right font-bold ${
                          inv.metrics.profitOrLossAmount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {inv.metrics.returnPercentage}% (R$ {inv.metrics.profitOrLossAmount.toFixed(2)})
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      Nenhum ativo cadastrado.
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

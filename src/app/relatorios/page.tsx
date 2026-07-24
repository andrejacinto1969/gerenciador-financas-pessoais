'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { FileText, Download, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics')
      .then(r => r.json())
      .then(d => {
        setData(d);
        setLoading(false);
      });
  }, []);

  const handleExportCSV = () => {
    window.open('/api/reports/export?format=csv', '_blank');
  };

  if (loading || !data) return null;

  const { kpis, categoryBreakdown } = data;

  return (
    <div className="flex-1 pb-16">
      <Header />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Relatórios Financeiros & DRE</h1>
            <p className="text-xs text-slate-400 mt-1">Demonstrativo de Resultado do Exercício e relatórios de fluxo de caixa.</p>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-lg shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Relatório em CSV</span>
          </button>
        </div>

        {/* DRE Table */}
        <div className="glass-panel p-6 rounded-2xl space-y-6 border border-slate-800">
          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Demonstrativo do Resultado Pessoal (DRE Mês Vigente)</span>
          </h3>

          <div className="space-y-3 text-xs">
            {/* Receita Bruta */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex justify-between font-bold text-emerald-400">
              <span>(+) RECEITAS TOTAIS DO MÊS</span>
              <span>R$ {kpis.monthlyIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>

            {/* Despesas Agrupadas por Categoria */}
            <div className="pl-4 space-y-2 border-l-2 border-slate-800 py-2">
              <p className="font-semibold text-slate-400 mb-2">(-) DEDUÇÕES E DESPESAS POR CATEGORIA</p>
              {categoryBreakdown.map((cat: any) => (
                <div key={cat.name} className="flex justify-between text-slate-300">
                  <span>• {cat.name}</span>
                  <span className="text-rose-400 font-medium">
                    - R$ {cat.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>

            {/* Resultado Liquido */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex justify-between font-black text-sm text-slate-100">
              <span>(=) RESULTADO OPERACIONAL LÍQUIDO (ECONOMIA DO MÊS)</span>
              <span className={kpis.netSavings >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                R$ {kpis.netSavings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

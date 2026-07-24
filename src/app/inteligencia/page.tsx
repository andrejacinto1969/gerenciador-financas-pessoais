'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { BrainCircuit, Sparkles, TrendingUp, AlertTriangle, Lightbulb } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

export default function IntelligencePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/intelligence')
      .then(r => r.json())
      .then(d => {
        setData(d);
        setLoading(false);
      });
  }, []);

  if (loading || !data) return null;

  const { diagnostics, projections } = data;

  return (
    <div className="flex-1 pb-16">
      <Header />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-3">
            <BrainCircuit className="w-7 h-7 text-indigo-400" />
            <span>Inteligência Financeira & Diagnósticos</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Análise comportamental automatizada, alertas de risco e projeções de saldo para 6 meses.
          </p>
        </div>

        {/* Diagnostics List */}
        <div className="space-y-4">
          <h3 className="font-bold text-slate-100 text-sm">Diagnósticos & Recomendações em Tempo Real</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {diagnostics.map((diag: any, i: number) => (
              <div
                key={i}
                className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-100 text-sm">{diag.title}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400">
                      {diag.type}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{diag.message}</p>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-400 italic">
                  💡 {diag.actionableTip}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Projections Chart */}
        <div className="glass-panel p-6 rounded-2xl space-y-6 border border-slate-800">
          <div>
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Projeção de Saldo Acumulado (Próximos 6 Meses)</span>
            </h3>
            <p className="text-xs text-slate-400">Estimativa baseada no seu padrão médio de receitas e despesas.</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projections}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="monthLabel" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="projectedBalance"
                  stroke="#6366F1"
                  strokeWidth={3}
                  dot={{ fill: '#6366F1', r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>
    </div>
  );
}

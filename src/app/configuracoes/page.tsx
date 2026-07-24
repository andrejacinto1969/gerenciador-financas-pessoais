'use client';

import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Settings, RefreshCw, Trash2, AlertTriangle, ShieldCheck, User } from 'lucide-react';

export default function SettingsPage() {
  const [loading, setLoading] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleResetData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/system/reset', { method: 'POST' });
      const resData = await res.json();
      if (res.ok) {
        alert(resData.message);
        window.location.href = '/';
      } else {
        alert(resData.error);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
      setShowConfirmModal(false);
    }
  };

  return (
    <div className="flex-1 pb-16 bg-slate-950">
      <Header />

      <main className="p-6 md:p-8 space-y-8 max-w-5xl mx-auto">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-3">
            <Settings className="w-7 h-7 text-indigo-400" />
            <span>Configurações do Sistema</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Gerenciamento do perfil, preferências e redefinição de dados.
          </p>
        </div>

        {/* Profile Card */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2 pb-3 border-b border-slate-800">
            <User className="w-4 h-4 text-indigo-400" />
            <span>Perfil do Usuário</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Nome Completo</label>
              <input
                type="text"
                readOnly
                value="André Jacinto"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">E-mail</label>
              <input
                type="email"
                readOnly
                value="andre@exemplo.com"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200"
              />
            </div>
          </div>
        </div>

        {/* Danger Zone: Reset Data */}
        <div className="glass-panel p-6 rounded-2xl border border-rose-500/30 bg-rose-950/10 space-y-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-rose-300 text-sm">Zerar Todos os Dados para Começar do Zero</h3>
              <p className="text-xs text-slate-400">
                Esta ação apaga todos os lançamentos demonstrativos, receitas, despesas, faturas, cartões, investimentos e metas cadastrados.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-[11px] text-slate-400">
              Uma nova conta bancária zerada com saldo R$ 0,00 será criada automaticamente para você inserir seus dados reais.
            </p>
            <button
              onClick={() => setShowConfirmModal(true)}
              className="flex items-center justify-center space-x-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-rose-500/20 shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Zerar Dados do Sistema</span>
            </button>
          </div>
        </div>

        {/* Modal de Confirmação */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-rose-500/40 rounded-2xl w-full max-w-md p-6 space-y-4">
              <div className="flex items-center space-x-3 text-rose-400">
                <AlertTriangle className="w-7 h-7" />
                <h3 className="font-bold text-slate-100 text-sm">Confirmação de Reset Total</h3>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Tem certeza absoluta que deseja <strong>zerar todos os valores e lançamentos</strong> do sistema para começar com números reais? Esta ação não pode ser desfeita.
              </p>

              <div className="flex justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 border border-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleResetData}
                  disabled={loading}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-500/20"
                >
                  {loading ? 'Zerando Dados...' : 'Sim, Zerar Tudo Agora'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

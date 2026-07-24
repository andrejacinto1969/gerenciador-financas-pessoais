'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Building2, Plus, Wallet, ShieldCheck } from 'lucide-react';

export default function AccountsPage() {
  const [data, setData] = useState<any>({ accounts: [], totalBalance: 0 });
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [bankName, setBankName] = useState('');
  const [initialBalance, setInitialBalance] = useState('');

  const fetchAccounts = async () => {
    try {
      const res = await fetch('/api/accounts');
      const resData = await res.json();
      setData(resData);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !bankName) return;

    await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, bankName, initialBalance: parseFloat(initialBalance || '0') }),
    });

    setShowModal(false);
    setName('');
    setBankName('');
    setInitialBalance('');
    fetchAccounts();
  };

  return (
    <div className="flex-1 pb-16">
      <Header onTransactionCreated={fetchAccounts} />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Contas Bancárias & Carteiras</h1>
            <p className="text-xs text-slate-400 mt-1">Gestão de saldos em conta corrente, poupança e dinheiro físico.</p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-lg shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Conta Bancária</span>
          </button>
        </div>

        {/* Total Balance Banner */}
        <div className="glass-panel p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-indigo-500/20 text-indigo-400">
              <Wallet className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Saldo Consolidado Total</p>
              <h2 className="text-3xl font-black text-slate-100 tracking-tight mt-1">
                R$ {(data.totalBalance || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
            </div>
          </div>
          <span className="flex items-center space-x-1.5 text-xs text-emerald-400 font-semibold px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <ShieldCheck className="w-4 h-4" />
            <span>Multi-contas Ativo</span>
          </span>
        </div>

        {/* Accounts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.accounts.map((acc: any) => (
            <div key={acc.id} className="glass-panel p-6 rounded-2xl space-y-4 border border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400" style={{ color: acc.color }}>
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-100 text-sm">{acc.name}</h3>
                    <p className="text-xs text-slate-400">{acc.bankName}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[11px] text-slate-400">Saldo Atual</p>
                <p className="text-xl font-bold text-slate-100 mt-0.5">
                  R$ {acc.currentBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Modal Nova Conta */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleCreateAccount} className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
              <h3 className="font-bold text-slate-100 text-sm">Adicionar Conta Bancária</h3>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nome da Conta</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Banco Inter - Corrente"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Instituição / Banco</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Banco Inter"
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Saldo Inicial (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={initialBalance}
                  onChange={e => setInitialBalance(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 border border-slate-700"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                  Salvar Conta
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

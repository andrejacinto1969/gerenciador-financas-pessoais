'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Building2, Plus, Wallet, ShieldCheck, Edit2, Trash2, X, Check } from 'lucide-react';

const ACCOUNT_TYPES: { [key: string]: string } = {
  CHECKING: 'Conta Corrente',
  SAVINGS: 'Poupança',
  PAYMENT: 'Pagamento',
  INVESTMENT: 'Investimentos',
  WALLET: 'Carteira / Dinheiro',
};

const PALETTE = ['#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4', '#64748B'];

export default function AccountsPage() {
  const [data, setData] = useState<any>({ accounts: [], totalBalance: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<any>(null);

  // Form states
  const [name, setName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState('CHECKING');
  const [initialBalance, setInitialBalance] = useState('');
  const [color, setColor] = useState('#3B82F6');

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

  const resetForm = () => {
    setName('');
    setBankName('');
    setAccountType('CHECKING');
    setInitialBalance('');
    setColor('#3B82F6');
    setEditingAccount(null);
    setShowCreateModal(false);
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (acc: any) => {
    setEditingAccount(acc);
    setName(acc.name);
    setBankName(acc.bankName);
    setAccountType(acc.accountType || 'CHECKING');
    setInitialBalance(acc.initialBalance.toString());
    setColor(acc.color || '#3B82F6');
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !bankName) return;

    await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        bankName,
        accountType,
        initialBalance: parseFloat(initialBalance || '0'),
        color,
      }),
    });

    resetForm();
    fetchAccounts();
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !name || !bankName) return;

    await fetch(`/api/accounts/${editingAccount.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        bankName,
        accountType,
        initialBalance: parseFloat(initialBalance || '0'),
        color,
      }),
    });

    resetForm();
    fetchAccounts();
  };

  const handleDeleteAccount = async (id: string) => {
    if (!confirm('Deseja realmente remover/arquivar esta conta bancária?')) return;

    await fetch(`/api/accounts/${id}`, {
      method: 'DELETE',
    });

    if (editingAccount?.id === id) resetForm();
    fetchAccounts();
  };

  return (
    <div className="flex-1 pb-16">
      <Header onTransactionCreated={fetchAccounts} />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Contas Bancárias & Carteiras</h1>
            <p className="text-xs text-slate-400 mt-1">Gestão de saldos, criação de contas, edição de saldo inicial e renomeação.</p>
          </div>

          <button
            onClick={openCreateModal}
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
            <div key={acc.id} className="glass-panel p-6 rounded-2xl space-y-4 border border-slate-800 relative group">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-3 rounded-xl bg-slate-800" style={{ color: acc.color }}>
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                      {acc.name}
                      <span className="text-[10px] font-normal px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        {ACCOUNT_TYPES[acc.accountType] || acc.accountType}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">{acc.bankName}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEditModal(acc)}
                    title="Renomear / Editar Saldo"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-all"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteAccount(acc.id)}
                    title="Excluir Conta"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[11px] text-slate-400">Saldo Inicial</p>
                  <p className="text-sm font-semibold text-slate-300 mt-0.5">
                    R$ {(acc.initialBalance || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Saldo Atual</p>
                  <p className="text-lg font-bold text-slate-100 mt-0.5">
                    R$ {(acc.currentBalance || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Modal Adicionar / Editar Conta */}
        {(showCreateModal || editingAccount) && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={editingAccount ? handleUpdateAccount : handleCreateAccount}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl relative"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="font-bold text-slate-100 text-sm">
                  {editingAccount ? 'Editar & Renomear Conta Bancária' : 'Adicionar Conta Bancária'}
                </h3>
                <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nome da Conta / Identificador</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Nubank Principal, Itaú Salário"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Instituição / Banco</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Banco Inter"
                    value={bankName}
                    onChange={e => setBankName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tipo de Conta</label>
                  <select
                    value={accountType}
                    onChange={e => setAccountType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="CHECKING">Conta Corrente</option>
                    <option value="SAVINGS">Poupança</option>
                    <option value="PAYMENT">Pagamento</option>
                    <option value="INVESTMENT">Investimento</option>
                    <option value="WALLET">Carteira / Dinheiro</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Saldo Inicial (R$) {editingAccount && <span className="text-[10px] text-indigo-400">(Ajusta o saldo atual automaticamente)</span>}
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={initialBalance}
                  onChange={e => setInitialBalance(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-2">Cor do Emblema</label>
                <div className="flex space-x-2">
                  {PALETTE.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${
                        color === c ? 'ring-2 ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {color === c && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                {editingAccount ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(editingAccount.id)}
                    className="text-xs text-rose-400 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir Conta
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 rounded-xl text-xs text-slate-400 border border-slate-700 hover:bg-slate-800"
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all">
                    {editingAccount ? 'Salvar Alterações' : 'Salvar Conta'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

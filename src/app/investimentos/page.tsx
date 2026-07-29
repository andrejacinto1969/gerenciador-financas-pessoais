'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import {
  TrendingUp,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Edit3,
  Trash2,
  History,
  X,
  Building,
  Layers,
  Coins,
  Wallet,
  PiggyBank,
  Landmark,
} from 'lucide-react';

interface InvestmentTransactionOrder {
  id: string;
  investmentId: string;
  type: string; // BUY (Aplicação), SELL (Resgate), DIVIDEND (Rendimento)
  quantity?: number;
  pricePerUnit?: number;
  fees?: number;
  totalAmount: number;
  date: string;
  supplierOrReceiver?: string | null;
  notes?: string | null;
}

interface InvestmentAsset {
  id: string;
  tickerName: string; // Nome da Aplicação
  assetType: string;  // CDB, TREASURY, SAVINGS, FIXED_INCOME, FUND
  institution: string;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  totalInvested: number;
  totalDividends?: number;
  orders: InvestmentTransactionOrder[];
  metrics: {
    totalApplied: number;
    currentValue: number;
    totalYields: number;
    profitOrLossAmount: number;
    totalReturnWithYields: number;
    returnPercentage: number;
  };
}

export default function InvestmentsPage() {
  const [data, setData] = useState<{ investments: InvestmentAsset[]; summary: any }>({
    investments: [],
    summary: {},
  });
  const [loading, setLoading] = useState(true);

  // Modals state
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);

  // Active selections
  const [selectedAsset, setSelectedAsset] = useState<InvestmentAsset | null>(null);
  const [editingMovement, setEditingMovement] = useState<InvestmentTransactionOrder | null>(null);

  // Forms state
  const [assetForm, setAssetForm] = useState({
    tickerName: '',
    assetType: 'CDB',
    institution: '',
    totalInvested: '',
    currentPrice: '',
    supplierOrReceiver: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [movementForm, setMovementForm] = useState({
    investmentId: '',
    type: 'BUY', // BUY (Aplicação), SELL (Resgate), DIVIDEND (Rendimento)
    totalAmount: '',
    fees: '0',
    supplierOrReceiver: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [priceForm, setPriceForm] = useState({
    investmentId: '',
    currentPrice: '',
  });

  const fetchInvestments = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/investments');
      const resData = await res.json();
      setData(resData);

      if (selectedAsset) {
        const updated = resData.investments.find((i: InvestmentAsset) => i.id === selectedAsset.id);
        if (updated) setSelectedAsset(updated);
      }
    } catch (err) {
      console.error('Erro ao buscar aplicações:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvestments();
  }, []);

  // Handler for New Application
  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/investments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...assetForm,
          currentPrice: assetForm.currentPrice || assetForm.totalInvested,
        }),
      });

      if (res.ok) {
        setIsAssetModalOpen(false);
        setAssetForm({
          tickerName: '',
          assetType: 'CDB',
          institution: '',
          totalInvested: '',
          currentPrice: '',
          supplierOrReceiver: '',
          notes: '',
          date: new Date().toISOString().split('T')[0],
        });
        await fetchInvestments();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao cadastrar aplicação');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handler for Movement (Aplicação, Resgate, Rendimento)
  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementForm.investmentId) return alert('Selecione uma aplicação');

    try {
      const url = editingMovement
        ? `/api/investments/${movementForm.investmentId}/transactions/${editingMovement.id}`
        : `/api/investments/${movementForm.investmentId}/transactions`;

      const method = editingMovement ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movementForm),
      });

      if (res.ok) {
        setIsMovementModalOpen(false);
        setEditingMovement(null);
        setMovementForm({
          investmentId: '',
          type: 'BUY',
          totalAmount: '',
          fees: '0',
          supplierOrReceiver: '',
          notes: '',
          date: new Date().toISOString().split('T')[0],
        });
        await fetchInvestments();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao salvar movimentação');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handler for Updating Current Balance
  const handleUpdatePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceForm.investmentId) return;

    try {
      const res = await fetch(`/api/investments/${priceForm.investmentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPrice: priceForm.currentPrice }),
      });

      if (res.ok) {
        setIsPriceModalOpen(false);
        await fetchInvestments();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao atualizar saldo atual');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete movement
  const handleDeleteMovement = async (investmentId: string, txId: string) => {
    if (!confirm('Deseja realmente excluir esta movimentação? O saldo da aplicação será recalculado.')) return;

    try {
      const res = await fetch(`/api/investments/${investmentId}/transactions/${txId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await fetchInvestments();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao excluir movimentação');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete asset
  const handleDeleteAsset = async (id: string, name: string) => {
    if (!confirm(`Deseja excluir a aplicação "${name}" e todo o seu histórico?`)) return;

    try {
      const res = await fetch(`/api/investments/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        if (selectedAsset?.id === id) setIsHistoryModalOpen(false);
        await fetchInvestments();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao excluir aplicação');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Helper modals
  const openNewMovementModal = (assetId?: string, defaultType: string = 'BUY') => {
    setEditingMovement(null);
    const targetAsset = data.investments.find((i) => i.id === assetId) || data.investments[0];
    setMovementForm({
      investmentId: assetId || targetAsset?.id || '',
      type: defaultType,
      totalAmount: '',
      fees: '0',
      supplierOrReceiver: targetAsset?.institution || '',
      notes: '',
      date: new Date().toISOString().split('T')[0],
    });
    setIsMovementModalOpen(true);
  };

  const openEditMovementModal = (tx: InvestmentTransactionOrder) => {
    setEditingMovement(tx);
    setMovementForm({
      investmentId: tx.investmentId,
      type: tx.type,
      totalAmount: tx.totalAmount ? tx.totalAmount.toString() : '',
      fees: tx.fees ? tx.fees.toString() : '0',
      supplierOrReceiver: tx.supplierOrReceiver || '',
      notes: tx.notes || '',
      date: new Date(tx.date).toISOString().split('T')[0],
    });
    setIsMovementModalOpen(true);
  };

  const openPriceModal = (asset: InvestmentAsset) => {
    setPriceForm({
      investmentId: asset.id,
      currentPrice: asset.currentPrice.toString(),
    });
    setSelectedAsset(asset);
    setIsPriceModalOpen(true);
  };

  const getAssetTypeBadge = (type: string) => {
    switch (type) {
      case 'CDB':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">CDB / Renda Fixa</span>;
      case 'TREASURY':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">Tesouro Direto</span>;
      case 'SAVINGS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">Poupança</span>;
      case 'FUND':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">Fundo de Investimento</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">Aplicação Financeira</span>;
    }
  };

  const getTxTypeBadge = (type: string) => {
    switch (type) {
      case 'BUY':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" /> Aplicação (Entrada)
          </span>
        );
      case 'SELL':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1">
            <ArrowDownRight className="w-3 h-3" /> Resgate (Saída)
          </span>
        );
      case 'DIVIDEND':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
            <Coins className="w-3 h-3 text-amber-400" /> Rendimento (Lucro)
          </span>
        );
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">{type}</span>;
    }
  };

  return (
    <div className="flex-1 pb-16 min-h-screen">
      <Header onTransactionCreated={fetchInvestments} />

      <main className="p-4 md:p-8 space-y-8 max-w-7xl mx-auto">
        {/* Page Title & Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
              <Landmark className="w-7 h-7 text-emerald-400" />
              Aplicações e Investimentos Financeiros
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Controle exclusivo em valores monetários (R$): Aplicações, Resgates, Rendimentos e saldos por instituição.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => openNewMovementModal(undefined, 'BUY')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold transition-all border border-slate-700 flex items-center gap-2 shadow-lg shadow-black/20"
            >
              <Coins className="w-4 h-4 text-emerald-400" />
              <span>+ Movimentação</span>
            </button>

            <button
              onClick={() => setIsAssetModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-900/30"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nova Aplicação</span>
            </button>
          </div>
        </div>

        {/* Portfolio Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 bg-slate-900/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Wallet className="w-16 h-16 text-blue-400" />
            </div>
            <p className="text-xs text-slate-400 font-medium">Total Aplicado (R$)</p>
            <h3 className="text-2xl font-black text-slate-100 mt-1">
              R$ {(data.summary?.totalPortfolioInvested || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">Capital total aplicado</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 bg-slate-900/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <TrendingUp className="w-16 h-16 text-emerald-400" />
            </div>
            <p className="text-xs text-slate-400 font-medium">Saldo Atual Consolidado (R$)</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">
              R$ {(data.summary?.totalPortfolioCurrentValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">Saldo atual das aplicações</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 bg-slate-900/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Coins className="w-16 h-16 text-amber-400" />
            </div>
            <p className="text-xs text-slate-400 font-medium">Rendimentos / Lucros Creditados (R$)</p>
            <h3 className="text-2xl font-black text-amber-400 mt-1">
              R$ {(data.summary?.totalPortfolioDividends || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-amber-400/70 mt-1">Total de rendimentos recebidos</p>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 bg-slate-900/50 relative overflow-hidden">
            <p className="text-xs text-slate-400 font-medium">Resultado Total Consolidado</p>
            <div className="flex items-center gap-2 mt-1">
              <h3
                className={`text-2xl font-black ${
                  (data.summary?.totalReturnWithDividends || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                R$ {(data.summary?.totalReturnWithDividends || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {(data.summary?.overallReturnPercentage || 0) >= 0 ? '+' : ''}
                {data.summary?.overallReturnPercentage || 0}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Valorização + Rendimentos</p>
          </div>
        </div>

        {/* Applications Table */}
        <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800/80">
          <div className="p-6 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Aplicações Financeiras Cadastradas ({data.investments?.length || 0})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Valores exclusivamente em Reais (R$). Clique no histórico para ver Aplicações, Resgates e Rendimentos.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="p-4">Aplicação / Descrição</th>
                  <th className="p-4">Categoria</th>
                  <th className="p-4">Instituição / Banco</th>
                  <th className="p-4 text-right">Valor Aplicado</th>
                  <th className="p-4 text-right">Saldo Atual</th>
                  <th className="p-4 text-right">Rendimentos Recebidos</th>
                  <th className="p-4 text-right">Rentabilidade Total</th>
                  <th className="p-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.investments && data.investments.length > 0 ? (
                  data.investments.map((inv) => {
                    const totalApplied = inv.metrics?.totalApplied ?? inv.totalInvested;
                    const currentValue = inv.metrics?.currentValue ?? inv.currentPrice;
                    const totalYields = inv.metrics?.totalYields ?? inv.totalDividends ?? 0;
                    const totalReturn = inv.metrics?.totalReturnWithYields ?? (currentValue - totalApplied + totalYields);
                    const returnPct = inv.metrics?.returnPercentage ?? 0;

                    return (
                      <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-4 font-bold text-slate-100">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                            <span className="text-sm font-black tracking-tight">{inv.tickerName}</span>
                          </div>
                        </td>
                        <td className="p-4">{getAssetTypeBadge(inv.assetType)}</td>
                        <td className="p-4 text-slate-300 font-medium">{inv.institution || '-'}</td>
                        <td className="p-4 text-right font-mono text-slate-200">
                          R$ {totalApplied.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-emerald-400">
                          R$ {currentValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-amber-400">
                          R$ {totalYields.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td
                          className={`p-4 text-right font-bold font-mono ${
                            totalReturn >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {returnPct}%{' '}
                          <span className="text-[11px] font-normal opacity-80">
                            (R$ {totalReturn.toFixed(2)})
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              title="Nova Aplicação / Movimento"
                              onClick={() => openNewMovementModal(inv.id, 'BUY')}
                              className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Entrada de Rendimento / Lucro"
                              onClick={() => openNewMovementModal(inv.id, 'DIVIDEND')}
                              className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 transition-all"
                            >
                              <Coins className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Atualizar Saldo Atual"
                              onClick={() => openPriceModal(inv)}
                              className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 transition-all"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Histórico de Movimentos"
                              onClick={() => {
                                setSelectedAsset(inv);
                                setIsHistoryModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 border border-purple-500/20 transition-all"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Excluir Aplicação"
                              onClick={() => handleDeleteAsset(inv.id, inv.tickerName)}
                              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-slate-500">
                      Nenhuma aplicação financeira cadastrada. Clique em <b>+ Nova Aplicação</b> para registrar seus investimentos.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* MODAL 1: Nova Aplicação */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-400" />
                Cadastrar Nova Aplicação Financeira
              </h3>
              <button
                onClick={() => setIsAssetModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Nome / Descrição da Aplicação *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: CDB Itaú 100% CDI, Tesouro Selic 2029"
                    value={assetForm.tickerName}
                    onChange={(e) => setAssetForm({ ...assetForm, tickerName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Categoria de Aplicação *</label>
                  <select
                    value={assetForm.assetType}
                    onChange={(e) => setAssetForm({ ...assetForm, assetType: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="CDB">CDB / Renda Fixa</option>
                    <option value="TREASURY">Tesouro Direto</option>
                    <option value="SAVINGS">Poupança</option>
                    <option value="FUND">Fundo de Investimento</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Instituição / Corretora / Banco *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Itaú Unibanco, XP Investimentos, BTG, Nubank"
                  value={assetForm.institution}
                  onChange={(e) => setAssetForm({ ...assetForm, institution: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Valor Aplicado Inicial (R$) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="5000.00"
                    value={assetForm.totalInvested}
                    onChange={(e) => setAssetForm({ ...assetForm, totalInvested: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Saldo Atual (R$)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="Deixe em branco se igual ao aplicado"
                    value={assetForm.currentPrice}
                    onChange={(e) => setAssetForm({ ...assetForm, currentPrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Fornecedor / Origem dos Valores</label>
                  <input
                    type="text"
                    placeholder="Ex: Conta Corrente Itaú, Resgate XP"
                    value={assetForm.supplierOrReceiver}
                    onChange={(e) => setAssetForm({ ...assetForm, supplierOrReceiver: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Data da Aplicação</label>
                  <input
                    type="date"
                    value={assetForm.date}
                    onChange={(e) => setAssetForm({ ...assetForm, date: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Observações</label>
                <input
                  type="text"
                  placeholder="Ex: Aplicação para reserva de emergência"
                  value={assetForm.notes}
                  onChange={(e) => setAssetForm({ ...assetForm, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAssetModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  Salvar Aplicação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Movimentação (Aplicação, Resgate, Rendimento) */}
      {isMovementModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Coins className="w-5 h-5 text-emerald-400" />
                {editingMovement ? 'Editar Movimentação' : 'Registrar Nova Movimentação Financeira'}
              </h3>
              <button
                onClick={() => setIsMovementModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Type selector tabs */}
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setMovementForm({ ...movementForm, type: 'BUY' })}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  movementForm.type === 'BUY'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Aplicação (Entrada)
              </button>

              <button
                type="button"
                onClick={() => setMovementForm({ ...movementForm, type: 'SELL' })}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  movementForm.type === 'SELL'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ArrowDownRight className="w-3.5 h-3.5" />
                Resgate (Saída)
              </button>

              <button
                type="button"
                onClick={() => setMovementForm({ ...movementForm, type: 'DIVIDEND' })}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  movementForm.type === 'DIVIDEND'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                Rendimento (Lucro)
              </button>
            </div>

            <form onSubmit={handleSaveMovement} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Selecione a Aplicação *</label>
                <select
                  disabled={!!editingMovement}
                  value={movementForm.investmentId}
                  onChange={(e) => setMovementForm({ ...movementForm, investmentId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                >
                  <option value="">-- Selecione a aplicação --</option>
                  {data.investments.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.tickerName} ({inv.institution}) - Saldo: R${' '}
                      {inv.currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  {movementForm.type === 'BUY'
                    ? 'Valor da Aplicação (R$) *'
                    : movementForm.type === 'SELL'
                    ? 'Valor do Resgate (R$) *'
                    : 'Valor do Rendimento/Lucro (R$) *'}
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="1000.00"
                  value={movementForm.totalAmount}
                  onChange={(e) => setMovementForm({ ...movementForm, totalAmount: e.target.value })}
                  className={`w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 font-bold focus:outline-none ${
                    movementForm.type === 'BUY'
                      ? 'focus:border-emerald-500 text-emerald-400'
                      : movementForm.type === 'SELL'
                      ? 'focus:border-rose-500 text-rose-400'
                      : 'focus:border-amber-500 text-amber-400'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    {movementForm.type === 'BUY'
                      ? 'Fornecedor / Origem dos Valores *'
                      : movementForm.type === 'SELL'
                      ? 'Receptor / Destino dos Valores *'
                      : 'Receptor / Conta de Depósito *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      movementForm.type === 'BUY'
                        ? 'Ex: Conta Itaú, Corretora XP'
                        : movementForm.type === 'SELL'
                        ? 'Ex: Banco do Brasil'
                        : 'Ex: Itaú, XP'
                    }
                    value={movementForm.supplierOrReceiver}
                    onChange={(e) => setMovementForm({ ...movementForm, supplierOrReceiver: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Data da Movimentação *</label>
                  <input
                    type="date"
                    required
                    value={movementForm.date}
                    onChange={(e) => setMovementForm({ ...movementForm, date: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Observações / Descrição</label>
                <input
                  type="text"
                  placeholder="Ex: Rendimento mensal CDB, Resgate parcial para gastos"
                  value={movementForm.notes}
                  onChange={(e) => setMovementForm({ ...movementForm, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsMovementModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2.5 rounded-xl text-white font-bold ${
                    movementForm.type === 'BUY'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : movementForm.type === 'SELL'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-amber-600 hover:bg-amber-500'
                  }`}
                >
                  Salvar Movimentação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Editar Saldo Atual */}
      {isPriceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-blue-400" />
                Atualizar Saldo Atual
              </h3>
              <button
                onClick={() => setIsPriceModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdatePrice} className="space-y-4 text-xs">
              <div>
                <p className="text-slate-400 font-medium mb-2">
                  Aplicação: <b className="text-slate-200">{selectedAsset?.tickerName}</b>
                </p>
                <label className="block font-semibold text-slate-300 mb-1">Novo Saldo Atual (R$) *</label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={priceForm.currentPrice}
                  onChange={(e) => setPriceForm({ ...priceForm, currentPrice: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 font-bold text-base focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsPriceModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  Atualizar Saldo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL / DRAWER 4: Histórico de Movimentos */}
      {isHistoryModalOpen && selectedAsset && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-6 shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-slate-100 tracking-tight">
                    Histórico de Movimentos: {selectedAsset.tickerName}
                  </h3>
                  {getAssetTypeBadge(selectedAsset.assetType)}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Instituição: <b className="text-slate-200">{selectedAsset.institution}</b> | Saldo Atual:{' '}
                  <b className="text-emerald-400 font-mono">
                    R$ {selectedAsset.currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </b>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => openNewMovementModal(selectedAsset.id, 'BUY')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Movimento</span>
                </button>
                <button
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="text-slate-400 hover:text-slate-200 p-1"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Content Table */}
            <div className="flex-1 overflow-y-auto pr-1">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 sticky top-0 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="p-3">Data</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3 text-right">Valor (R$)</th>
                    <th className="p-3">Fornecedor / Receptor</th>
                    <th className="p-3">Observações</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {selectedAsset.orders && selectedAsset.orders.length > 0 ? (
                    selectedAsset.orders.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-3 text-slate-300 font-sans font-medium">
                          {new Date(tx.date).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="p-3 font-sans">{getTxTypeBadge(tx.type)}</td>
                        <td
                          className={`p-3 text-right font-bold font-mono ${
                            tx.type === 'BUY'
                              ? 'text-emerald-400'
                              : tx.type === 'SELL'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          R$ {tx.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-slate-300 font-sans">
                          {tx.supplierOrReceiver ? (
                            <span className="font-semibold text-slate-200">{tx.supplierOrReceiver}</span>
                          ) : (
                            <span className="text-slate-500 font-normal">-</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-400 font-sans truncate max-w-[200px]">
                          {tx.notes || '-'}
                        </td>
                        <td className="p-3 text-center font-sans">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              title="Editar Movimento"
                              onClick={() => openEditMovementModal(tx)}
                              className="p-1.5 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Excluir Movimento"
                              onClick={() => handleDeleteMovement(selectedAsset.id, tx.id)}
                              className="p-1.5 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-sans">
                        Nenhum movimento registrado nesta aplicação.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="border-t border-slate-800 pt-4 flex justify-end">
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

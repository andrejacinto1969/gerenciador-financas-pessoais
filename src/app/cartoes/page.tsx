'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { ModalNewTransaction } from '@/components/ui/ModalNewTransaction';
import {
  CreditCard,
  CheckCircle2,
  Calendar as CalendarIcon,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Receipt,
  ShoppingBag,
  Clock,
  Wallet,
  TrendingDown,
  Filter,
  RefreshCw,
  DollarSign,
} from 'lucide-react';

const CARD_BRANDS = ['Visa', 'Mastercard', 'Elo', 'Amex', 'Hipercard', 'Outros'];
const PALETTE = ['#8B5CF6', '#EC4899', '#3B82F6', '#10B981', '#F59E0B', '#6366F1', '#64748B'];

export default function CreditCardsPage() {
  const [cards, setCards] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [cardTransactions, setCardTransactions] = useState<any[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loading, setLoading] = useState(true);

  // Período de data selecionado pelo usuário
  const today = new Date();
  const defaultStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const defaultEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

  const [startDateFilter, setStartDateFilter] = useState(defaultStart);
  const [endDateFilter, setEndDateFilter] = useState(defaultEnd);

  // Modal states for Create / Edit Credit Card
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCard, setEditingCard] = useState<any>(null);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Visa');
  const [totalLimit, setTotalLimit] = useState('');
  const [closingDay, setClosingDay] = useState('25');
  const [dueDay, setDueDay] = useState('5');
  const [color, setColor] = useState('#8B5CF6');

  const fetchCardsData = async () => {
    try {
      const [cardsRes, accRes, txRes] = await Promise.all([
        fetch('/api/credit-cards').then(r => r.json()),
        fetch('/api/accounts').then(r => r.json()),
        fetch('/api/transactions').then(r => r.json()),
      ]);

      setCards(Array.isArray(cardsRes) ? cardsRes : []);
      setAccounts(accRes.accounts || []);

      const creditTxs = Array.isArray(txRes)
        ? txRes.filter((t: any) => t.paymentMethod === 'CREDIT_CARD' || t.creditCardId)
        : [];
      setCardTransactions(creditTxs);

      if (accRes.accounts && accRes.accounts.length > 0) {
        setSelectedAccountId(accRes.accounts[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCardsData();
  }, []);

  const resetCardForm = () => {
    setName('');
    setBrand('Visa');
    setTotalLimit('');
    setClosingDay('25');
    setDueDay('5');
    setColor('#8B5CF6');
    setEditingCard(null);
    setShowCreateModal(false);
  };

  const openCreateModal = () => {
    resetCardForm();
    setShowCreateModal(true);
  };

  const openEditModal = (card: any) => {
    setEditingCard(card);
    setName(card.name);
    setBrand(card.brand || 'Visa');
    setTotalLimit(card.totalLimit.toString());
    setClosingDay(card.closingDay.toString());
    setDueDay(card.dueDay.toString());
    setColor(card.color || '#8B5CF6');
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !totalLimit) return;

    await fetch('/api/credit-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        brand,
        totalLimit: parseFloat(totalLimit),
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
        color,
      }),
    });

    resetCardForm();
    fetchCardsData();
  };

  const handleUpdateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard || !name || !totalLimit) return;

    await fetch(`/api/credit-cards/${editingCard.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        brand,
        totalLimit: parseFloat(totalLimit),
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
        color,
      }),
    });

    resetCardForm();
    fetchCardsData();
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm('Deseja realmente remover/arquivar este cartão de crédito?')) return;

    await fetch(`/api/credit-cards/${id}`, {
      method: 'DELETE',
    });

    if (editingCard?.id === id) resetCardForm();
    fetchCardsData();
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!confirm('Deseja excluir esta despesa do cartão?')) return;

    await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    fetchCardsData();
  };

  const openPayInvoiceModal = (card: any, invoice: any, amountToPay: number) => {
    setSelectedInvoice({
      id: invoice?.id || null,
      creditCardId: card.id,
      cardName: card.name,
      month: invoice?.month || new Date().getMonth() + 1,
      year: invoice?.year || new Date().getFullYear(),
      totalAmount: amountToPay,
      startDate: startDateFilter || card.currentCycleStart?.split('T')[0],
      endDate: endDateFilter || card.currentCycleEnd?.split('T')[0],
    });
  };

  const handlePayInvoice = async () => {
    if (!selectedInvoice || !selectedAccountId) return;

    try {
      const res = await fetch('/api/credit-cards/pay-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id || null,
          creditCardId: selectedInvoice.creditCardId,
          startDate: selectedInvoice.startDate,
          endDate: selectedInvoice.endDate,
          accountId: selectedAccountId,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        alert(resData.message || 'Fatura paga com sucesso!');
        setSelectedInvoice(null);
        fetchCardsData();
      } else {
        alert(resData.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const setPresetThisMonth = () => {
    setStartDateFilter(defaultStart);
    setEndDateFilter(defaultEnd);
  };

  const setPresetClosingCycle = () => {
    if (cards.length > 0) {
      const closingDayNum = cards[0].closingDay || 25;
      const t = new Date();
      let start: Date;
      let end: Date;

      if (t.getDate() >= closingDayNum) {
        start = new Date(t.getFullYear(), t.getMonth(), closingDayNum);
        end = new Date(t.getFullYear(), t.getMonth() + 1, closingDayNum - 1);
      } else {
        start = new Date(t.getFullYear(), t.getMonth() - 1, closingDayNum);
        end = new Date(t.getFullYear(), t.getMonth(), closingDayNum - 1);
      }
      setStartDateFilter(start.toISOString().split('T')[0]);
      setEndDateFilter(end.toISOString().split('T')[0]);
    }
  };

  const clearDateFilter = () => {
    setStartDateFilter('');
    setEndDateFilter('');
  };

  // Filtrar transações de acordo com o intervalo selecionado pelo usuário
  const getFilteredTransactions = (cardId?: string) => {
    return cardTransactions.filter(tx => {
      if (cardId && tx.creditCardId !== cardId) return false;
      if (!startDateFilter && !endDateFilter) return true;
      const txDateStr = new Date(tx.date).toISOString().split('T')[0];
      if (startDateFilter && txDateStr < startDateFilter) return false;
      if (endDateFilter && txDateStr > endDateFilter) return false;
      return true;
    });
  };

  const filteredAllTransactions = getFilteredTransactions();

  const totalSelectedPeriodSpent = cards.reduce((sum, card) => {
    const cardTxs = getFilteredTransactions(card.id);
    return sum + cardTxs.reduce((tSum, tx) => tSum + tx.amount, 0);
  }, 0);

  const totalLimitAvailable = cards.reduce((acc, c) => acc + (c.limitAvailable || 0), 0);

  return (
    <div className="flex-1 pb-16">
      <Header onTransactionCreated={fetchCardsData} />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">Cartões de Crédito & Faturas</h1>
            <p className="text-xs text-slate-400 mt-1">
              O valor da fatura a pagar considera estritamente os lançamentos em aberto no Período Selecionado.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsTransactionModalOpen(true)}
              className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-purple-400" />
              <span>Nova Despesa no Cartão</span>
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-lg shadow-purple-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Cartão de Crédito</span>
            </button>
          </div>
        </div>

        {/* Seletor de Período de Datas */}
        <div className="glass-panel p-5 rounded-2xl border border-purple-500/20 bg-slate-900/90 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                <Filter className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-100 text-sm">Filtro de Período da Fatura</h3>
                <p className="text-[11px] text-slate-400">Altere o período de datas para recalcular a fatura e selecionar os itens a pagar.</p>
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={setPresetThisMonth}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition-all"
              >
                Mês Atual
              </button>
              <button
                type="button"
                onClick={setPresetClosingCycle}
                className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 font-medium transition-all"
              >
                Ciclo de Fechamento
              </button>
              <button
                type="button"
                onClick={clearDateFilter}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 font-medium transition-all flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Ver Tudo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-slate-800/80 items-end">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                <CalendarIcon className="w-3.5 h-3.5 text-purple-400" /> Data Inicial
              </label>
              <input
                type="date"
                value={startDateFilter}
                onChange={e => setStartDateFilter(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                <CalendarIcon className="w-3.5 h-3.5 text-purple-400" /> Data Final
              </label>
              <input
                type="date"
                value={endDateFilter}
                onChange={e => setEndDateFilter(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
              <span className="text-slate-400">Intervalo Ativo:</span>
              <span className="font-semibold text-purple-300">
                {startDateFilter ? new Date(startDateFilter + 'T00:00:00').toLocaleDateString('pt-BR') : 'Início'}
                {' → '}
                {endDateFilter ? new Date(endDateFilter + 'T00:00:00').toLocaleDateString('pt-BR') : 'Fim'}
              </span>
            </div>
          </div>
        </div>

        {/* Banner Consolidado */}
        <div className="glass-panel p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-purple-950/30 to-slate-900 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center space-x-4">
            <div className="p-3.5 rounded-2xl bg-purple-500/20 text-purple-400">
              <TrendingDown className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Valor Total das Faturas no Período Selecionado</p>
              <h2 className="text-3xl font-black text-slate-100 tracking-tight mt-1">
                R$ {totalSelectedPeriodSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
              <p className="text-[11px] text-purple-300/80 mt-0.5">
                Soma dos gastos de todos os cartões entre as datas selecionadas
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4 border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-6">
            <div className="p-3.5 rounded-2xl bg-emerald-500/20 text-emerald-400">
              <Wallet className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Limite Disponível Consolidado</p>
              <h2 className="text-3xl font-black text-emerald-400 tracking-tight mt-1">
                R$ {totalLimitAvailable.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Capacidade de crédito disponível em todos os cartões cadastrados
              </p>
            </div>
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map(card => {
            const cardPeriodTxs = getFilteredTransactions(card.id);
            const periodSpent = cardPeriodTxs.reduce((sum, tx) => sum + tx.amount, 0);

            // Transações em ABERTO no período selecionado
            const periodUnpaidTxs = cardPeriodTxs.filter(tx => tx.status !== 'PAID');
            const periodUnpaidAmount = periodUnpaidTxs.reduce((sum, tx) => sum + tx.amount, 0);

            const unpaidInvoice = card.unpaidInvoice || card.invoices?.find((i: any) => i.status !== 'PAID');

            return (
              <div
                key={card.id}
                className="glass-panel p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between space-y-5 border border-slate-800 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 rounded-xl bg-slate-800" style={{ color: card.color }}>
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-100 text-sm">{card.name}</h3>
                      <p className="text-xs text-slate-400">{card.brand}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold px-2 py-1 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                      {card.usagePercentage}% em Uso
                    </span>

                    <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditModal(card)}
                        title="Editar Cartão"
                        className="p-1 rounded-lg text-slate-400 hover:text-purple-400 hover:bg-slate-800 transition-all"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        title="Excluir Cartão"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Valor Total da Fatura no Período Selecionado pelo Usuário */}
                <div className="p-4 rounded-xl bg-slate-900/90 border border-purple-500/30 space-y-2 shadow-inner">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-purple-300 flex items-center gap-1.5">
                      <CalendarIcon className="w-3.5 h-3.5 text-purple-400" />
                      Gastos Totais no Período
                    </span>
                    <span className="text-[10px] font-normal text-slate-400">
                      Fechamento: Dia {card.closingDay}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-2xl font-black text-rose-400 tracking-tight">
                      R$ {periodSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 px-2 py-0.5 rounded bg-slate-800">
                      {cardPeriodTxs.length} item(ns)
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
                    Período: {startDateFilter ? new Date(startDateFilter + 'T00:00:00').toLocaleDateString('pt-BR') : 'Início'} até {endDateFilter ? new Date(endDateFilter + 'T00:00:00').toLocaleDateString('pt-BR') : 'Fim'}
                  </p>
                </div>

                {/* Progresso de Limite */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Limite Utilizado Total</span>
                    <span className="font-bold text-slate-200">
                      R$ {(card.limitUsed || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-rose-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, card.usagePercentage || 0)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                    <span>Disp: R$ {(card.limitAvailable || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    <span>Total: R$ {(card.totalLimit || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                {/* Bloco: Fatura em Aberto no Período Selecionado e Botão Pagar Fatura Lado a Lado */}
                <div className="pt-2 border-t border-slate-800">
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-purple-500/30 flex items-center justify-between gap-3 shadow-lg">
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-1.5">
                        <span className={`w-2 h-2 rounded-full ${periodUnpaidAmount > 0 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                        <p className="text-[11px] font-bold text-slate-200">
                          A Pagar no Período Selecionado
                        </p>
                      </div>
                      <p className="text-base font-black text-rose-400">
                        R$ {periodUnpaidAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Vencimento: Dia {card.dueDay}
                      </p>
                    </div>

                    {periodUnpaidAmount > 0 ? (
                      <button
                        onClick={() => openPayInvoiceModal(card, unpaidInvoice, periodUnpaidAmount)}
                        className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-purple-500/20 active:scale-95 transition-all flex items-center space-x-1.5 whitespace-nowrap"
                      >
                        <DollarSign className="w-4 h-4" />
                        <span>Pagar Fatura</span>
                      </button>
                    ) : (
                      <span className="flex items-center space-x-1 text-emerald-400 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Período Pago</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Despesas Lançadas no Cartão Section */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Receipt className="w-5 h-5 text-purple-400" />
              <h2 className="font-bold text-slate-100 text-base">Despesas do Cartão no Período Selecionado</h2>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              Total de {filteredAllTransactions.length} lançamento(s)
            </span>
          </div>

          {filteredAllTransactions.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-400 text-xs">
              Nenhuma despesa com Cartão de Crédito encontrada no período selecionado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-3">Data</th>
                    <th className="p-3">Descrição</th>
                    <th className="p-3">Cartão</th>
                    <th className="p-3">Categoria</th>
                    <th className="p-3">Parcelamento</th>
                    <th className="p-3">Status Fatura</th>
                    <th className="p-3 text-right">Valor</th>
                    <th className="p-3 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredAllTransactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-3 text-slate-300">
                        {new Date(tx.date).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="p-3 font-semibold text-slate-100">
                        {tx.description}
                        {tx.establishment && (
                          <span className="block text-[10px] text-slate-400 font-normal">
                            {tx.establishment}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-300">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <CreditCard className="w-3.5 h-3.5 text-purple-400" />
                          {tx.creditCard?.name || 'Cartão de Crédito'}
                        </span>
                      </td>
                      <td className="p-3 text-slate-300">
                        {tx.category?.name || 'Geral'}
                      </td>
                      <td className="p-3 text-slate-300">
                        {tx.totalInstallments > 1
                          ? `${tx.installmentNumber}/${tx.totalInstallments}`
                          : 'À vista'}
                      </td>
                      <td className="p-3">
                        {tx.status === 'PAID' ? (
                          <span className="inline-flex items-center space-x-1 text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Paga</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Aberto</span>
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-bold text-rose-400">
                        R$ {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleDeleteTransaction(tx.id)}
                          title="Excluir Despesa"
                          className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Cadastrar / Editar Cartão de Crédito */}
        {(showCreateModal || editingCard) && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={editingCard ? handleUpdateCard : handleCreateCard}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl relative"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="font-bold text-slate-100 text-sm">
                  {editingCard ? 'Editar Cartão de Crédito' : 'Cadastrar Novo Cartão de Crédito'}
                </h3>
                <button type="button" onClick={resetCardForm} className="text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nome do Cartão / Identificador</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Nubank Purple, XP Infinite, Itaú Click"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Bandeira</label>
                  <select
                    value={brand}
                    onChange={e => setBrand(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                  >
                    {CARD_BRANDS.map(b => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Limite Total (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="Ex: 5000.00"
                    value={totalLimit}
                    onChange={e => setTotalLimit(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Dia de Fechamento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    placeholder="25"
                    value={closingDay}
                    onChange={e => setClosingDay(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Dia de Vencimento</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    placeholder="5"
                    value={dueDay}
                    onChange={e => setDueDay(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-2">Cor do Cartão</label>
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
                {editingCard ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(editingCard.id)}
                    className="text-xs text-rose-400 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir Cartão
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={resetCardForm}
                    className="px-4 py-2 rounded-xl text-xs text-slate-400 border border-slate-700 hover:bg-slate-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all"
                  >
                    {editingCard ? 'Salvar Alterações' : 'Cadastrar Cartão'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Modal de Pagamento de Fatura (UC02) */}
        {selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="font-bold text-slate-100 text-sm">Pagar Fatura do Cartão de Crédito</h3>
                <button type="button" onClick={() => setSelectedInvoice(null)} className="text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 space-y-1">
                <p className="text-xs text-purple-300 font-medium">
                  Cartão: <strong>{selectedInvoice.cardName}</strong>
                </p>
                <p className="text-sm font-black text-rose-400">
                  Valor a Pagar no Período: R$ {(selectedInvoice.totalAmount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                {selectedInvoice.startDate && selectedInvoice.endDate && (
                  <p className="text-[10px] text-slate-400">
                    Período Selecionado: {new Date(selectedInvoice.startDate + 'T00:00:00').toLocaleDateString('pt-BR')} até {new Date(selectedInvoice.endDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Debitar de qual Conta Bancária?</label>
                <select
                  value={selectedAccountId}
                  onChange={e => setSelectedAccountId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (Saldo Atual: R$ {(acc.currentBalance || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 border border-slate-700 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handlePayInvoice}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                >
                  Confirmar Pagamento
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Nova Despesa */}
        <ModalNewTransaction
          isOpen={isTransactionModalOpen}
          onClose={() => setIsTransactionModalOpen(false)}
          onSuccess={fetchCardsData}
        />
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { X, ArrowDownCircle, ArrowUpCircle, Coins, CreditCard, Building2 } from 'lucide-react';

export function ModalNewTransaction({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [type, setType] = useState<'INCOME' | 'EXPENSE' | 'INVESTMENT'>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [accountId, setAccountId] = useState('');
  const [creditCardId, setCreditCardId] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('1');
  const [establishment, setEstablishment] = useState('');
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));

  const [categories, setCategories] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [cards, setCards] = useState<any[]>([]);
  const [investments, setInvestments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (categories.length > 0) {
      const filtered = categories.filter(c => {
        if (type === 'EXPENSE') return c.type === 'EXPENSE' && c.name !== 'Investimento Aporte';
        if (type === 'INCOME') return c.type === 'INCOME';
        if (type === 'INVESTMENT') return c.type === 'INVESTMENT' || c.name === 'Investimento Aporte';
        return c.type === type;
      });
      if (filtered.length > 0) setCategoryId(filtered[0].id);
    }
  }, [type, categories]);

  const fetchData = async () => {
    try {
      const [catRes, accRes, cardRes, invRes] = await Promise.all([
        fetch('/api/categories').then(r => r.json()),
        fetch('/api/accounts').then(r => r.json()),
        fetch('/api/credit-cards').then(r => r.json()),
        fetch('/api/investments').then(r => r.json()),
      ]);

      const catList = catRes || [];
      const accList = accRes.accounts || [];
      const invList = invRes.investments || [];

      setCategories(catList);
      setAccounts(accList);
      setCards(cardRes || []);
      setInvestments(invList);

      if (catList.length > 0) {
        const filtered = catList.filter((c: any) => {
          if (type === 'EXPENSE') return c.type === 'EXPENSE' && c.name !== 'Investimento Aporte';
          if (type === 'INCOME') return c.type === 'INCOME';
          if (type === 'INVESTMENT') return c.type === 'INVESTMENT' || c.name === 'Investimento Aporte';
          return c.type === type;
        });
        if (filtered.length > 0) setCategoryId(filtered[0].id);
      }

      if (accList.length > 0) {
        setAccountId(accList[0].id);
      } else if (invList.length > 0) {
        setAccountId(`inv_${invList[0].id}`);
      }

      if (cardRes && cardRes.length > 0) {
        setCreditCardId(cardRes[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description || !categoryId) return;

    setLoading(true);
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          amount,
          date,
          description,
          categoryId,
          paymentMethod,
          accountId: paymentMethod !== 'CREDIT_CARD' ? accountId : null,
          creditCardId: paymentMethod === 'CREDIT_CARD' ? creditCardId : null,
          totalInstallments: parseInt(totalInstallments),
          establishment,
          status: 'PAID',
        }),
      });

      if (res.ok) {
        onSuccess();
        onClose();
        // Reset form
        setAmount('');
        setDescription('');
        setEstablishment('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const filteredCategories = categories.filter(c => {
    if (type === 'EXPENSE') return c.type === 'EXPENSE' && c.name !== 'Investimento Aporte';
    if (type === 'INCOME') return c.type === 'INCOME';
    if (type === 'INVESTMENT') return c.type === 'INVESTMENT' || c.name === 'Investimento Aporte';
    return c.type === type;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-bold text-slate-100 text-lg">Novo Lançamento Financeiro</h2>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Type Tabs: Despesa, Receita, Investimento / Aporte */}
        <div className="grid grid-cols-3 p-2 bg-slate-950 gap-2 border-b border-slate-800">
          <button
            type="button"
            onClick={() => setType('EXPENSE')}
            className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
              type === 'EXPENSE'
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ArrowDownCircle className="w-4 h-4 text-rose-400" />
            <span>Despesa</span>
          </button>

          <button
            type="button"
            onClick={() => setType('INCOME')}
            className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
              type === 'INCOME'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
            <span>Receita</span>
          </button>

          <button
            type="button"
            onClick={() => setType('INVESTMENT')}
            className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
              type === 'INVESTMENT'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Coins className="w-4 h-4 text-cyan-400" />
            <span>Investimento</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Amount & Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0,00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 font-semibold text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Data</label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 font-medium focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-slate-400 font-medium mb-1">Descrição</label>
            <input
              type="text"
              required
              placeholder={
                type === 'INVESTMENT'
                  ? 'Ex: Aporte Tesouro Selic, CDB Itaú'
                  : 'Ex: Supermercado Carrefour'
              }
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-slate-400 font-medium mb-1">Categoria</label>
            <select
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 focus:outline-none focus:border-indigo-500"
            >
              {filteredCategories.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Method & Source Account */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Forma de Pagamento</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="PIX">Pix</option>
                <option value="BANK_TRANSFER">Transferência</option>
                <option value="DEBIT_CARD">Débito</option>
                {type !== 'INVESTMENT' && <option value="CREDIT_CARD">Crédito</option>}
                <option value="CASH">Dinheiro</option>
              </select>
            </div>

            {paymentMethod === 'CREDIT_CARD' && type !== 'INVESTMENT' ? (
              <div>
                <label className="block text-slate-400 font-medium mb-1">Cartão de Crédito</label>
                <select
                  value={creditCardId}
                  onChange={e => setCreditCardId(e.target.value)}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {cards.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-slate-400 font-medium mb-1">
                  {type === 'INCOME' ? 'Conta Destino (Recebimento)' : 'Conta de Origem'}
                </label>
                <select
                  value={accountId}
                  onChange={e => setAccountId(e.target.value)}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 text-slate-100 focus:outline-none focus:border-indigo-500 font-medium"
                >
                  <optgroup label="Contas Bancárias">
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name} (R$ {(a.currentBalance || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                      </option>
                    ))}
                  </optgroup>

                  {investments.length > 0 && (
                    <optgroup label="Aplicações / Investimentos">
                      {investments.map(i => (
                        <option key={`inv_${i.id}`} value={`inv_${i.id}`}>
                          📊 {i.tickerName} - {i.institution || 'Aplicação'} (R$ {(i.currentPrice || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="pt-4 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2.5 rounded-xl text-white font-semibold shadow-lg active:scale-95 transition-all ${
                type === 'INVESTMENT'
                  ? 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20'
              }`}
            >
              {loading ? 'Salvando...' : 'Salvar Lançamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

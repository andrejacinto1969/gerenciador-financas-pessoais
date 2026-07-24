'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { CreditCard, CheckCircle2, DollarSign, Calendar } from 'lucide-react';

export default function CreditCardsPage() {
  const [cards, setCards] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCards = async () => {
    try {
      const [cardsRes, accRes] = await Promise.all([
        fetch('/api/credit-cards').then(r => r.json()),
        fetch('/api/accounts').then(r => r.json()),
      ]);

      setCards(Array.isArray(cardsRes) ? cardsRes : []);
      setAccounts(accRes.accounts || []);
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
    fetchCards();
  }, []);

  const handlePayInvoice = async () => {
    if (!selectedInvoice || !selectedAccountId) return;

    try {
      const res = await fetch('/api/credit-cards/pay-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          accountId: selectedAccountId,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        alert(resData.message);
        setSelectedInvoice(null);
        fetchCards();
      } else {
        alert(resData.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="flex-1 pb-16">
      <Header onTransactionCreated={fetchCards} />

      <main className="p-8 space-y-8 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight">Cartões de Crédito & Faturas</h1>
          <p className="text-xs text-slate-400 mt-1">
            Controle de limites disponíveis, faturas fechadas e projeção de compras futuras.
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map(card => (
            <div
              key={card.id}
              className="glass-panel p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between space-y-6 border border-slate-800"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-100 text-sm">{card.name}</h3>
                    <p className="text-xs text-slate-400">{card.brand}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  {card.usagePercentage}% em Uso
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Limite Utilizado</span>
                  <span className="font-bold text-rose-400">
                    R$ {card.limitUsed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-rose-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, card.usagePercentage)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                  <span>Disp: R$ {card.limitAvailable.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  <span>Total: R$ {card.totalLimit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Fechamento: Dia {card.closingDay}</span>
                </span>
                <span>Vencimento: Dia {card.dueDay}</span>
              </div>

              {/* Invoice Actions */}
              {card.invoices && card.invoices.length > 0 && (
                <div className="pt-2">
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-400">Fatura {card.invoices[0].month}/{card.invoices[0].year}</p>
                      <p className="font-bold text-slate-100 text-xs">
                        R$ {card.invoices[0].totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    {card.invoices[0].status === 'PAID' ? (
                      <span className="flex items-center space-x-1 text-emerald-400 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Paga</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => setSelectedInvoice(card.invoices[0])}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] transition-all"
                      >
                        Pagar Fatura
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Modal de Pagamento de Fatura (UC02) */}
        {selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
              <h3 className="font-bold text-slate-100 text-sm">Quitar Fatura de Cartão de Crédito</h3>
              <p className="text-xs text-slate-400">
                Valor da Fatura: <strong className="text-slate-200">R$ {selectedInvoice.totalAmount.toFixed(2)}</strong>
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Debitar de qual Conta Bancária?</label>
                <select
                  value={selectedAccountId}
                  onChange={e => setSelectedAccountId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100"
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (Saldo: R$ {acc.currentBalance.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 border border-slate-700"
                >
                  Cancelar
                </button>
                <button
                  onClick={handlePayInvoice}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  Confirmar Pagamento
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

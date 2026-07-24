'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Bell, Plus, Moon, Sun, CheckCircle2, AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { ModalNewTransaction } from '@/components/ui/ModalNewTransaction';

export function Header({ onTransactionCreated }: { onTransactionCreated?: () => void }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }

    fetchNotifications();

    // Event listener para fechar dropdown ao clicar fora
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const [analyticsRes, intelRes] = await Promise.all([
        fetch('/api/analytics').then(r => r.json()),
        fetch('/api/intelligence').then(r => r.json()),
      ]);

      const items: any[] = [];

      // Alertas de Próximos Vencimentos
      if (analyticsRes.upcomingBills && analyticsRes.upcomingBills.length > 0) {
        analyticsRes.upcomingBills.forEach((bill: any) => {
          items.push({
            id: bill.id,
            type: 'BILL',
            title: 'Conta Prestes a Vencer',
            message: `${bill.description} no valor de R$ ${bill.amount.toFixed(2)} vence em breve.`,
            time: 'Hoje',
            icon: AlertTriangle,
            color: 'text-amber-400',
          });
        });
      }

      // Alertas de Inteligência IA
      if (intelRes.diagnostics && intelRes.diagnostics.length > 0) {
        intelRes.diagnostics.forEach((diag: any, index: number) => {
          items.push({
            id: `intel-${index}`,
            type: 'INTEL',
            title: diag.title,
            message: diag.message,
            time: 'Agora',
            icon: ShieldCheck,
            color: diag.type === 'ALERT' ? 'text-rose-400' : 'text-indigo-400',
          });
        });
      }

      setAlerts(items);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTheme = () => {
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    }
  };

  const removeAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  return (
    <>
      <header className="h-20 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30 transition-colors duration-300">
        {/* Global Search */}
        <div className="relative w-72 md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pesquisar lançamentos... (Ctrl+K)"
            className="w-full bg-slate-800/60 border border-slate-700/60 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-500"
          />
        </div>

        {/* Quick Actions & Profile */}
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Lançamento</span>
          </button>

          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-xl border border-slate-800 bg-slate-800/40 text-slate-400 hover:text-slate-200 transition-all"
            title={isDarkMode ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>

          {/* Central de Notificações / Sino (Módulo 15) */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="p-2.5 rounded-xl border border-slate-800 bg-slate-800/40 text-slate-400 hover:text-slate-200 transition-all relative"
              title="Notificações e Alertas"
            >
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute top-2 right-2 ring-4 ring-slate-900 animate-ping" />
              )}
              {alerts.length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute top-2 right-2 ring-4 ring-slate-900" />
              )}
            </button>

            {/* Dropdown Popover de Alertas */}
            {isNotificationsOpen && (
              <div className="absolute right-0 mt-3 w-80 md:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Bell className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-bold text-slate-100 text-xs">Central de Alertas ({alerts.length})</h3>
                  </div>
                  {alerts.length > 0 && (
                    <button
                      onClick={() => setAlerts([])}
                      className="text-[11px] text-slate-400 hover:text-indigo-400"
                    >
                      Limpar Tudo
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60 p-1">
                  {alerts.length > 0 ? (
                    alerts.map((alert: any) => {
                      const Icon = alert.icon || AlertTriangle;
                      return (
                        <div
                          key={alert.id}
                          className="p-3.5 hover:bg-slate-800/40 transition-colors flex items-start space-x-3 group relative rounded-xl"
                        >
                          <div className={`p-2 rounded-lg bg-slate-800/80 ${alert.color} shrink-0 mt-0.5`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 pr-4">
                            <h4 className="font-bold text-slate-200 text-xs">{alert.title}</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{alert.message}</p>
                            <span className="text-[10px] text-slate-500 mt-1 block">{alert.time}</span>
                          </div>
                          <button
                            onClick={() => removeAlert(alert.id)}
                            className="text-slate-500 hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity absolute top-3 right-3"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-500">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500/40 mx-auto mb-2" />
                      <p>Nenhum alerta pendente.</p>
                      <p className="text-[11px] text-slate-600 mt-1">Suas finanças estão todas em dia!</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <ModalNewTransaction
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          if (onTransactionCreated) onTransactionCreated();
          fetchNotifications();
        }}
      />
    </>
  );
}

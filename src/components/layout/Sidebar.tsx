'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ArrowUpDown,
  CreditCard,
  Building2,
  TrendingUp,
  Target,
  FileText,
  BrainCircuit,
  Settings,
  Wallet,
} from 'lucide-react';

import { APP_VERSION } from '@/lib/version';

const menuItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transacoes', label: 'Transações', icon: ArrowUpDown },
  { href: '/cartoes', label: 'Cartões de Crédito', icon: CreditCard },
  { href: '/contas', label: 'Contas Bancárias', icon: Building2 },
  { href: '/investimentos', label: 'Investimentos', icon: TrendingUp },
  { href: '/metas', label: 'Metas Financeiras', icon: Target },
  { href: '/relatorios', label: 'Relatórios', icon: FileText },
  { href: '/inteligencia', label: 'Inteligência', icon: BrainCircuit },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-900/90 flex flex-col justify-between hidden md:flex shrink-0 min-h-screen">
      <div>
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-slate-100 text-lg leading-tight">FinançasApp</h1>
            <span className="text-xs text-indigo-400 font-medium">Gestor SaaS Premium</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="p-4 space-y-1.5">
          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shadow-md shadow-indigo-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User / Footer */}
      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-xs">
              AJ
            </div>
            <div className="text-xs">
              <p className="font-semibold text-slate-200">André Jacinto</p>
              <p className="text-slate-500 truncate max-w-[110px]">andre@exemplo.com</p>
            </div>
          </div>
          <Settings className="w-4 h-4 text-slate-400 cursor-pointer hover:text-slate-200" />
        </div>

        <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-slate-500 font-medium">
          <span>Versão do sistema:</span>
          <span className="font-mono text-indigo-400 font-semibold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
            v{APP_VERSION}
          </span>
        </div>
      </div>
    </aside>
  );
}

import './globals.css';
import { Sidebar } from '@/components/layout/Sidebar';

export const metadata = {
  title: 'FinançasApp - Sistema Gerenciador de Finanças Pessoais',
  description: 'Plataforma SaaS completa de controle financeiro, investimentos, metas e inteligência orçamentária.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="flex min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {children}
        </div>
      </body>
    </html>
  );
}

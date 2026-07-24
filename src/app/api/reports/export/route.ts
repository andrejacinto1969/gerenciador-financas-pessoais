import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'csv';

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { category: true, account: true, creditCard: true },
      orderBy: { date: 'desc' },
    });

    if (format === 'csv') {
      const headers = ['Data', 'Tipo', 'Descrição', 'Valor', 'Categoria', 'Conta/Cartão', 'Status', 'Método Pagto'];
      const rows = transactions.map(t => [
        new Date(t.date).toLocaleDateString('pt-BR'),
        t.type,
        `"${t.description.replace(/"/g, '""')}"`,
        t.amount.toFixed(2),
        `"${t.category.name}"`,
        `"${t.account?.name || t.creditCard?.name || 'N/A'}"`,
        t.status,
        t.paymentMethod,
      ]);

      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename=relatorio_financas_${new Date().toISOString().substring(0, 10)}.csv`,
        },
      });
    }

    return NextResponse.json({ transactions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    const tx = await prisma.transaction.findUnique({ where: { id } });
    if (!tx) return NextResponse.json({ error: 'Transação não encontrada' }, { status: 404 });

    // RN19 - Estorno automático de saldo se já paga em conta
    if (tx.accountId && tx.status === 'PAID') {
      const rollbackDelta = tx.type === 'INCOME' ? -tx.amount : tx.amount;
      await prisma.account.update({
        where: { id: tx.accountId },
        data: { currentBalance: { increment: rollbackDelta } },
      });
    }

    // Se ligada a uma fatura de cartão, subtrair do total da fatura
    if (tx.invoiceId) {
      await prisma.creditCardInvoice.update({
        where: { id: tx.invoiceId },
        data: { totalAmount: { decrement: tx.amount } },
      });
    }

    await prisma.transaction.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Transação excluída e saldo estornado com sucesso.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

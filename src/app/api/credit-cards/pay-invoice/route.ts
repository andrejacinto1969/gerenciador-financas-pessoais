import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { invoiceId, accountId } = await request.json();

    const invoice = await prisma.creditCardInvoice.findUnique({
      where: { id: invoiceId },
      include: { creditCard: true, transactions: true },
    });

    if (!invoice) return NextResponse.json({ error: 'Fatura não encontrada' }, { status: 404 });
    if (invoice.status === 'PAID') return NextResponse.json({ error: 'Esta fatura já está paga.' }, { status: 400 });

    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return NextResponse.json({ error: 'Conta bancária de débito não encontrada' }, { status: 404 });

    const amountToPay = invoice.totalAmount;

    // 1. Debitar Saldo da Conta Bancária (RN01)
    await prisma.account.update({
      where: { id: accountId },
      data: { currentBalance: { decrement: amountToPay } },
    });

    // 2. Marcar Fatura como PAGA
    await prisma.creditCardInvoice.update({
      where: { id: invoiceId },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });

    // 3. Atualizar Status das Transações Vinculadas a esta Fatura para PAID
    await prisma.transaction.updateMany({
      where: { invoiceId: invoice.id },
      data: { status: 'PAID' },
    });

    // 4. Criar registro de transação de saída da conta bancária
    const user = await prisma.user.findFirst();
    const catOut = await prisma.category.findFirst({ where: { name: 'Assinaturas' } });

    await prisma.transaction.create({
      data: {
        userId: user!.id,
        type: 'EXPENSE',
        amount: amountToPay,
        date: new Date(),
        description: `Pagamento Fatura ${invoice.creditCard.name} (${invoice.month}/${invoice.year})`,
        status: 'PAID',
        paymentMethod: 'BANK_TRANSFER',
        categoryId: catOut?.id || (await prisma.category.findFirst())!.id,
        accountId: account.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Fatura de R$ ${amountToPay.toFixed(2)} paga com sucesso via ${account.name}.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

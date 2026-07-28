import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CreditCardManager } from '@/core/domain-services/CreditCardManager';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { invoiceId, accountId, creditCardId, startDate: customStart, endDate: customEnd } = body;

    let invoice = null;
    let cardId = creditCardId;

    if (invoiceId) {
      invoice = await prisma.creditCardInvoice.findUnique({
        where: { id: invoiceId },
        include: { creditCard: true },
      });
      if (invoice) {
        cardId = invoice.creditCardId;
      }
    }

    const card = await prisma.creditCard.findUnique({ where: { id: cardId } });
    if (!card) return NextResponse.json({ error: 'Cartão de crédito não encontrado' }, { status: 400 });

    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return NextResponse.json({ error: 'Conta bancária de débito não encontrada' }, { status: 404 });

    // Determinar o intervalo de datas estrito para pagamento da fatura
    let startDate: Date;
    let endDate: Date;

    if (customStart && customEnd) {
      startDate = new Date(customStart + 'T00:00:00');
      endDate = new Date(customEnd + 'T23:59:59.999');
    } else if (invoice) {
      startDate = new Date(invoice.year, invoice.month - 2, card.closingDay, 0, 0, 0, 0);
      endDate = new Date(invoice.year, invoice.month - 1, card.closingDay - 1, 23, 59, 59, 999);
    } else {
      const cycle = CreditCardManager.getInvoiceCycle(card.closingDay);
      startDate = cycle.startDate;
      endDate = cycle.endDate;
    }

    // Buscar todos os lançamentos em ABERTO (PENDING) no intervalo de datas especificado
    const pendingTransactions = await prisma.transaction.findMany({
      where: {
        creditCardId: card.id,
        status: 'PENDING',
        date: { gte: startDate, lte: endDate },
      },
    });

    // Se houver registro formal de fatura, incluir também transações vinculadas a ela
    let invoiceTxs: typeof pendingTransactions = [];
    if (invoice) {
      invoiceTxs = await prisma.transaction.findMany({
        where: {
          invoiceId: invoice.id,
          status: 'PENDING',
        },
      });
    }

    // Unificar e remover duplicados por ID
    const allPendingMap = new Map();
    [...pendingTransactions, ...invoiceTxs].forEach(t => allPendingMap.set(t.id, t));
    const finalPendingList = Array.from(allPendingMap.values());

    const amountToPay = finalPendingList.reduce((sum, t) => sum + t.amount, 0);
    const invoiceName = `${card.name} (${startDate.toLocaleDateString('pt-BR')} a ${endDate.toLocaleDateString('pt-BR')})`;

    if (amountToPay <= 0) {
      return NextResponse.json(
        { error: 'Não há despesas em aberto a serem pagas nesta fatura/período selecionado.' },
        { status: 400 }
      );
    }

    // 1. Debitar Saldo da Conta Bancária (RN01)
    await prisma.account.update({
      where: { id: accountId },
      data: { currentBalance: { decrement: amountToPay } },
    });

    // 2. Se houver registro de fatura no banco, marcar como PAGA
    if (invoice) {
      await prisma.creditCardInvoice.update({
        where: { id: invoice.id },
        data: {
          status: 'PAID',
          paidAt: new Date(),
        },
      });
    }

    // 3. Atualizar Status Fatura para 'PAID' (Paga) de TODOS os itens no intervalo de datas da fatura
    const updateResult = await prisma.transaction.updateMany({
      where: {
        id: { in: finalPendingList.map(t => t.id) },
      },
      data: { status: 'PAID' },
    });

    // 4. Registrar a transação de pagamento como saída na conta bancária
    const user = await prisma.user.findFirst();
    const catOut = (await prisma.category.findFirst({ where: { name: 'Cartão Crédito' } }))
      || (await prisma.category.findFirst({ where: { name: 'Assinaturas' } }))
      || (await prisma.category.findFirst());

    await prisma.transaction.create({
      data: {
        userId: user!.id,
        type: 'EXPENSE',
        amount: amountToPay,
        date: new Date(),
        description: `Pagamento Fatura ${invoiceName}`,
        status: 'PAID',
        paymentMethod: 'BANK_TRANSFER',
        categoryId: catOut!.id,
        accountId: account.id,
      },
    });

    return NextResponse.json({
      success: true,
      countUpdated: updateResult.count,
      message: `Fatura de R$ ${amountToPay.toFixed(2)} paga com sucesso via ${account.name}! ${updateResult.count} item(ns) no período selecionado alterados para Paga.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

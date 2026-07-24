import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CreditCardManager } from '@/core/domain-services/CreditCardManager';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const categoryId = searchParams.get('categoryId');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const month = searchParams.get('month');
    const year = searchParams.get('year');

    // Buscar usuário default
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const whereClause: any = { userId: user.id };

    if (type) whereClause.type = type;
    if (categoryId) whereClause.categoryId = categoryId;
    if (status) whereClause.status = status;
    if (search) {
      whereClause.OR = [
        { description: { contains: search } },
        { establishment: { contains: search } },
        { notes: { contains: search } },
      ];
    }

    if (month && year) {
      const start = new Date(parseInt(year), parseInt(month) - 1, 1);
      const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      whereClause.date = { gte: start, lte: end };
    }

    const transactions = await prisma.transaction.findMany({
      where: whereClause,
      include: {
        category: true,
        account: true,
        creditCard: true,
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json(transactions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      type,
      amount,
      date,
      description,
      categoryId,
      accountId,
      creditCardId,
      paymentMethod,
      totalInstallments = 1,
      notes,
      establishment,
      status = 'PAID',
    } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const txDate = new Date(date);

    // Se for parcelado via Cartão de Crédito (RN04)
    if (paymentMethod === 'CREDIT_CARD' && creditCardId && totalInstallments > 1) {
      const card = await prisma.creditCard.findUnique({ where: { id: creditCardId } });
      if (!card) return NextResponse.json({ error: 'Cartão não encontrado' }, { status: 400 });

      const plans = CreditCardManager.calculateInstallmentPlan(
        parseFloat(amount),
        parseInt(totalInstallments),
        txDate,
        card.closingDay,
        card.dueDay
      );

      const installationGroupId = crypto.randomUUID();
      const createdTransactions = [];

      for (const plan of plans) {
        // Garantir fatura
        const invoiceYear = plan.dueDate.getFullYear();
        const invoiceMonth = plan.dueDate.getMonth() + 1;

        let invoice = await prisma.creditCardInvoice.findFirst({
          where: { creditCardId: card.id, year: invoiceYear, month: invoiceMonth },
        });

        if (!invoice) {
          invoice = await prisma.creditCardInvoice.create({
            data: {
              creditCardId: card.id,
              year: invoiceYear,
              month: invoiceMonth,
              dueDate: plan.dueDate,
              status: 'OPEN',
            },
          });
        }

        const tx = await prisma.transaction.create({
          data: {
            userId: user.id,
            type,
            amount: plan.amount,
            date: plan.dueDate,
            description: `${description} (${plan.installmentNumber}/${plan.totalInstallments})`,
            status: 'PENDING',
            paymentMethod: 'CREDIT_CARD',
            categoryId,
            creditCardId: card.id,
            invoiceId: invoice.id,
            installmentNumber: plan.installmentNumber,
            totalInstallments: plan.totalInstallments,
            installationGroupId,
            notes,
            establishment,
          },
        });

        // Atualizar total da fatura
        await prisma.creditCardInvoice.update({
          where: { id: invoice.id },
          data: { totalAmount: { increment: plan.amount } },
        });

        createdTransactions.push(tx);
      }

      return NextResponse.json({ success: true, count: createdTransactions.length, transactions: createdTransactions });
    }

    // Transação Avulsa (À vista ou Débito / Pix)
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        type,
        amount: parseFloat(amount),
        date: txDate,
        description,
        status,
        paymentMethod,
        categoryId,
        accountId: accountId || null,
        creditCardId: creditCardId || null,
        notes,
        establishment,
      },
    });

    // Se a transação é efetuada em conta bancária e status é PAID, atualizar saldo da conta (RN01)
    if (accountId && status === 'PAID') {
      const delta = type === 'INCOME' ? parseFloat(amount) : -parseFloat(amount);
      await prisma.account.update({
        where: { id: accountId },
        data: { currentBalance: { increment: delta } },
      });
    }

    return NextResponse.json(transaction);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

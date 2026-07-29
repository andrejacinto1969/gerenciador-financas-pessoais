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
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const creditCardId = searchParams.get('creditCardId');
    const sortBy = searchParams.get('sortBy');
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc';

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const whereClause: any = { userId: user.id };

    if (type) whereClause.type = type;
    if (categoryId) whereClause.categoryId = categoryId;
    if (status) whereClause.status = status;
    if (creditCardId) whereClause.creditCardId = creditCardId;
    if (search) {
      whereClause.OR = [
        { description: { contains: search } },
        { establishment: { contains: search } },
        { notes: { contains: search } },
      ];
    }

    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) {
        const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
        whereClause.date.gte = new Date(sYear, sMonth - 1, sDay, 0, 0, 0, 0);
      }
      if (endDate) {
        const [eYear, eMonth, eDay] = endDate.split('-').map(Number);
        whereClause.date.lte = new Date(eYear, eMonth - 1, eDay, 23, 59, 59, 999);
      }
    } else if (month && year) {
      const start = new Date(parseInt(year), parseInt(month) - 1, 1);
      const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      whereClause.date = { gte: start, lte: end };
    }

    let orderBy: any = { date: 'desc' };
    if (sortBy === 'amount') {
      orderBy = { amount: sortOrder };
    } else if (sortBy === 'date') {
      orderBy = { date: sortOrder };
    }

    const transactions = await prisma.transaction.findMany({
      where: whereClause,
      include: {
        category: true,
        account: true,
        creditCard: true,
        invoice: true,
      },
      orderBy,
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
      creditCardId: inputCardId,
      paymentMethod,
      totalInstallments = 1,
      notes,
      establishment,
      status = 'PAID',
    } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const txDate = new Date(date);
    const numInstallments = parseInt(totalInstallments || '1');

    // Se for Cartão de Crédito (Avulso ou Parcelado)
    if (paymentMethod === 'CREDIT_CARD') {
      let card = null;
      if (inputCardId) {
        card = await prisma.creditCard.findUnique({ where: { id: inputCardId } });
      }
      if (!card) {
        card = await prisma.creditCard.findFirst({ where: { userId: user.id, isArchived: false } });
      }
      if (!card) {
        return NextResponse.json(
          { error: 'Nenhum cartão de crédito cadastrado. Por favor, cadastre um cartão primeiro.' },
          { status: 400 }
        );
      }

      const plans = CreditCardManager.calculateInstallmentPlan(
        parseFloat(amount),
        numInstallments,
        txDate,
        card.closingDay,
        card.dueDay
      );

      const installationGroupId = crypto.randomUUID();
      const createdTransactions = [];

      for (const plan of plans) {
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
            type: type || 'EXPENSE',
            amount: plan.amount,
            date: numInstallments > 1 ? plan.dueDate : txDate,
            description:
              numInstallments > 1
                ? `${description} (${plan.installmentNumber}/${plan.totalInstallments})`
                : description,
            status: 'PENDING',
            paymentMethod: 'CREDIT_CARD',
            categoryId,
            creditCardId: card.id,
            invoiceId: invoice.id,
            installmentNumber: plan.installmentNumber,
            totalInstallments: plan.totalInstallments,
            installationGroupId: numInstallments > 1 ? installationGroupId : null,
            notes,
            establishment,
          },
        });

        await prisma.creditCardInvoice.update({
          where: { id: invoice.id },
          data: { totalAmount: { increment: plan.amount } },
        });

        createdTransactions.push(tx);
      }

      return NextResponse.json(
        numInstallments > 1
          ? { success: true, count: createdTransactions.length, transactions: createdTransactions }
          : createdTransactions[0]
      );
    }

    const isInvestmentSource = accountId && accountId.startsWith('inv_');
    const actualAccountId = isInvestmentSource ? null : (accountId || null);

    // Transação Avulsa (Pix, Débito, Transferência, Dinheiro)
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
        accountId: actualAccountId,
        notes,
        establishment,
      },
    });

    if (status === 'PAID') {
      const val = parseFloat(amount);

      if (isInvestmentSource) {
        const investmentId = accountId.replace('inv_', '');
        const inv = await prisma.investment.findUnique({ where: { id: investmentId } });

        if (inv) {
          const delta = (type === 'INVESTMENT' || type === 'INCOME') ? val : -val;
          const newCurrentPrice = Math.max(0, inv.currentPrice + delta);

          await prisma.investment.update({
            where: { id: investmentId },
            data: {
              currentPrice: Math.round(newCurrentPrice * 100) / 100,
              totalInvested: (type === 'INVESTMENT' || type === 'INCOME')
                ? Math.round((inv.totalInvested + val) * 100) / 100
                : Math.max(0, Math.round((inv.totalInvested - val) * 100) / 100),
            },
          });

          await prisma.investmentTransaction.create({
            data: {
              investmentId: inv.id,
              type: (type === 'INVESTMENT' || type === 'INCOME') ? 'BUY' : 'SELL',
              quantity: 1,
              pricePerUnit: val,
              fees: 0,
              totalAmount: val,
              date: txDate,
              supplierOrReceiver: inv.institution || 'Destino Lançamento',
              notes: description,
            },
          });
        }
      } else if (actualAccountId) {
        const delta = type === 'INCOME' ? val : -val;
        await prisma.account.update({
          where: { id: actualAccountId },
          data: { currentBalance: { increment: delta } },
        });
      }
    }

    return NextResponse.json(transaction);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

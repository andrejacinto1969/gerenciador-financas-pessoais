import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    // Excluir dados vinculados
    await prisma.transactionTag.deleteMany();
    await prisma.attachment.deleteMany();
    await prisma.transaction.deleteMany({ where: { userId: user.id } });
    await prisma.creditCardInvoice.deleteMany();
    await prisma.creditCard.deleteMany({ where: { userId: user.id } });
    await prisma.investmentTransaction.deleteMany();
    await prisma.investment.deleteMany({ where: { userId: user.id } });
    await prisma.goalDeposit.deleteMany();
    await prisma.goal.deleteMany({ where: { userId: user.id } });
    await prisma.recurrence.deleteMany({ where: { userId: user.id } });
    await prisma.alert.deleteMany({ where: { userId: user.id } });
    await prisma.account.deleteMany({ where: { userId: user.id } });

    // Criar uma conta bancária inicial limpa com saldo R$ 0,00
    await prisma.account.create({
      data: {
        userId: user.id,
        name: 'Conta Corrente Principal',
        bankName: 'Meu Banco',
        accountType: 'CHECKING',
        initialBalance: 0,
        currentBalance: 0,
        color: '#3B82F6',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Todos os dados foram zerados com sucesso! O sistema está pronto para seus lançamentos reais.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

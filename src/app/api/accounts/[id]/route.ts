import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { name, bankName, accountType, initialBalance, color } = body;

    const existingAccount = await prisma.account.findUnique({
      where: { id },
    });

    if (!existingAccount) {
      return NextResponse.json({ error: 'Conta não encontrada' }, { status: 404 });
    }

    const newInitialBalance = initialBalance !== undefined ? parseFloat(initialBalance) : existingAccount.initialBalance;
    const balanceDiff = newInitialBalance - existingAccount.initialBalance;

    const updatedAccount = await prisma.account.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingAccount.name,
        bankName: bankName !== undefined ? bankName : existingAccount.bankName,
        accountType: accountType !== undefined ? accountType : existingAccount.accountType,
        initialBalance: newInitialBalance,
        currentBalance: existingAccount.currentBalance + balanceDiff,
        color: color !== undefined ? color : existingAccount.color,
      },
    });

    return NextResponse.json(updatedAccount);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Soft delete or archive account
    const archivedAccount = await prisma.account.update({
      where: { id },
      data: { isArchived: true },
    });

    return NextResponse.json({ message: 'Conta removida com sucesso', account: archivedAccount });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

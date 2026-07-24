import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const accounts = await prisma.account.findMany({
      where: { userId: user.id, isArchived: false },
      orderBy: { createdAt: 'asc' },
    });

    const totalBalance = accounts.reduce((acc, curr) => acc + curr.currentBalance, 0);

    return NextResponse.json({
      accounts,
      totalBalance: Math.round(totalBalance * 100) / 100,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, bankName, accountType, initialBalance, color } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const initBal = parseFloat(initialBalance || 0);

    const account = await prisma.account.create({
      data: {
        userId: user.id,
        name,
        bankName,
        accountType: accountType || 'CHECKING',
        initialBalance: initBal,
        currentBalance: initBal,
        color: color || '#3B82F6',
      },
    });

    return NextResponse.json(account);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

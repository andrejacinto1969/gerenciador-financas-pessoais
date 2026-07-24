import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { GoalCalculator } from '@/core/domain-services/GoalCalculator';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const goals = await prisma.goal.findMany({
      where: { userId: user.id },
      include: { deposits: true },
      orderBy: { targetDate: 'asc' },
    });

    const goalsWithMetrics = goals.map(goal => {
      const progressPercent = GoalCalculator.calculateProgress(goal.currentAmount, goal.targetAmount);
      const suggestedMonthlyDeposit = GoalCalculator.calculateSuggestedMonthlyDeposit(
        goal.currentAmount,
        goal.targetAmount,
        new Date(goal.targetDate)
      );

      return {
        ...goal,
        progressPercent,
        suggestedMonthlyDeposit,
      };
    });

    return NextResponse.json(goalsWithMetrics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, targetAmount, initialAmount = 0, targetDate, color, icon } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const goal = await prisma.goal.create({
      data: {
        userId: user.id,
        title,
        targetAmount: parseFloat(targetAmount),
        currentAmount: parseFloat(initialAmount),
        targetDate: new Date(targetDate),
        color: color || '#10B981',
        icon: icon || 'target',
      },
    });

    return NextResponse.json(goal);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

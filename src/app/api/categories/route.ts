import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    // Auto-rename 'Assinaturas' to 'Cartão Crédito' if found
    await prisma.category.updateMany({
      where: { name: 'Assinaturas' },
      data: { name: 'Cartão Crédito' },
    });

    // Auto-migrate 'Investimento Aporte' category to type 'INVESTMENT'
    await prisma.category.updateMany({
      where: { name: 'Investimento Aporte' },
      data: { type: 'INVESTMENT' },
    });

    const categories = await prisma.category.findMany({
      where: { OR: [{ userId: user.id }, { isSystem: true }] },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, type, icon, color } = body;

    const user = await prisma.user.findFirst();
    if (!user) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

    const category = await prisma.category.create({
      data: {
        userId: user.id,
        name,
        type,
        icon: icon || 'tag',
        color: color || '#10B981',
      },
    });

    return NextResponse.json(category);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

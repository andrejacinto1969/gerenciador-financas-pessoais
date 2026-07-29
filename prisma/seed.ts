import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando Seed do Banco de Dados Financeiro...');

  // 1. Criar Usuário Principal
  const user = await prisma.user.upsert({
    where: { email: 'andre@exemplo.com' },
    update: {},
    create: {
      name: 'André Jacinto',
      email: 'andre@exemplo.com',
      passwordHash: '$2a$10$e8vE9V9zD.19k.X991.2eeQ3eX3.98', // Hash mock
      currency: 'BRL',
      language: 'pt-BR',
      theme: 'dark',
    },
  });

  console.log(`👤 Usuário criado: ${user.name}`);

  // 2. Criar Categorias Padrão (Sistema)
  const defaultCategories = [
    // Receitas
    { name: 'Salário', type: 'INCOME', icon: 'briefcase', color: '#10B981', isSystem: true },
    { name: 'Freelance', type: 'INCOME', icon: 'laptop', color: '#3B82F6', isSystem: true },
    { name: 'Dividendos', type: 'INCOME', icon: 'trending-up', color: '#8B5CF6', isSystem: true },
    { name: 'Rendimentos', type: 'INCOME', icon: 'percent', color: '#F59E0B', isSystem: true },

    // Despesas
    { name: 'Alimentação', type: 'EXPENSE', icon: 'shopping-cart', color: '#EF4444', isSystem: true },
    { name: 'Moradia', type: 'EXPENSE', icon: 'home', color: '#F97316', isSystem: true },
    { name: 'Saúde', type: 'EXPENSE', icon: 'heart', color: '#EC4899', isSystem: true },
    { name: 'Veículo', type: 'EXPENSE', icon: 'car', color: '#6366F1', isSystem: true },
    { name: 'Lazer', type: 'EXPENSE', icon: 'smile', color: '#14B8A6', isSystem: true },
    { name: 'Cartão Crédito', type: 'EXPENSE', icon: 'credit-card', color: '#A855F7', isSystem: true },
    { name: 'Investimento Aporte', type: 'INVESTMENT', icon: 'piggy-bank', color: '#06B6D4', isSystem: true },
  ];

  for (const cat of defaultCategories) {
    await prisma.category.create({
      data: {
        ...cat,
        userId: user.id,
      },
    });
  }

  const categories = await prisma.category.findMany({ where: { userId: user.id } });
  const catSalario = categories.find(c => c.name === 'Salário')!;
  const catFree = categories.find(c => c.name === 'Freelance')!;
  const catAlim = categories.find(c => c.name === 'Alimentação')!;
  const catMoradia = categories.find(c => c.name === 'Moradia')!;
  const catLazer = categories.find(c => c.name === 'Lazer')!;
  const catVeiculo = categories.find(c => c.name === 'Veículo')!;

  // 3. Criar Contas Bancárias
  const accountInter = await prisma.account.create({
    data: {
      userId: user.id,
      name: 'Banco Inter - Corrente',
      bankName: 'Banco Inter',
      accountType: 'CHECKING',
      initialBalance: 5000.0,
      currentBalance: 12450.0,
      color: '#F97316',
    },
  });

  const accountNubank = await prisma.account.create({
    data: {
      userId: user.id,
      name: 'Nubank Reserva',
      bankName: 'Nubank',
      accountType: 'SAVINGS',
      initialBalance: 10000.0,
      currentBalance: 18500.0,
      color: '#8B5CF6',
    },
  });

  console.log('🏦 Contas Bancárias criadas');

  // 4. Criar Cartões de Crédito
  const cardNubank = await prisma.creditCard.create({
    data: {
      userId: user.id,
      name: 'Nubank Ultravioleta',
      brand: 'Mastercard',
      totalLimit: 15000.0,
      closingDay: 25,
      dueDay: 5,
      color: '#8B5CF6',
    },
  });

  console.log('💳 Cartão de Crédito criado');

  // 5. Criar Fatura do Cartão
  const invoiceJuly = await prisma.creditCardInvoice.create({
    data: {
      creditCardId: cardNubank.id,
      year: 2026,
      month: 7,
      totalAmount: 1850.0,
      status: 'OPEN',
      dueDate: new Date(2026, 7, 5),
    },
  });

  // 6. Criar Tags
  const tagMercado = await prisma.tag.create({
    data: { userId: user.id, name: 'MercadoMensal', color: '#EF4444' },
  });
  const tagTrabalho = await prisma.tag.create({
    data: { userId: user.id, name: 'ProjetosTrabalho', color: '#3B82F6' },
  });

  // 7. Registros de Transações
  const now = new Date();

  // Receitas
  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'INCOME',
      amount: 12500.0,
      date: new Date(now.getFullYear(), now.getMonth(), 5),
      description: 'Salário Mensal Tech Lead',
      status: 'PAID',
      paymentMethod: 'BANK_TRANSFER',
      categoryId: catSalario.id,
      accountId: accountInter.id,
    },
  });

  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'INCOME',
      amount: 2800.0,
      date: new Date(now.getFullYear(), now.getMonth(), 15),
      description: 'Projeto Freelance Design System',
      status: 'PAID',
      paymentMethod: 'PIX',
      categoryId: catFree.id,
      accountId: accountInter.id,
    },
  });

  // Despesas em Conta
  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'EXPENSE',
      amount: 2400.0,
      date: new Date(now.getFullYear(), now.getMonth(), 2),
      description: 'Aluguel & Condomínio',
      status: 'PAID',
      paymentMethod: 'PIX',
      categoryId: catMoradia.id,
      accountId: accountInter.id,
      establishment: 'Administradora Imóveis',
    },
  });

  // Despesas no Cartão de Crédito
  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'EXPENSE',
      amount: 450.0,
      date: new Date(now.getFullYear(), now.getMonth(), 10),
      description: 'Supermercado Carrefour',
      status: 'PAID',
      paymentMethod: 'CREDIT_CARD',
      categoryId: catAlim.id,
      creditCardId: cardNubank.id,
      invoiceId: invoiceJuly.id,
      establishment: 'Carrefour S/A',
      city: 'São Paulo',
      state: 'SP',
    },
  });

  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'EXPENSE',
      amount: 350.0,
      date: new Date(now.getFullYear(), now.getMonth(), 12),
      description: 'Jantar Restaurante Outback',
      status: 'PAID',
      paymentMethod: 'CREDIT_CARD',
      categoryId: catLazer.id,
      creditCardId: cardNubank.id,
      invoiceId: invoiceJuly.id,
    },
  });

  // 8. Investimentos
  const inv1 = await prisma.investment.create({
    data: {
      userId: user.id,
      tickerName: 'Tesouro Selic 2029',
      assetType: 'TREASURY',
      institution: 'Banco Inter',
      quantity: 5.2,
      averagePrice: 14200.0,
      currentPrice: 14650.0,
      totalInvested: 73840.0,
    },
  });

  const inv2 = await prisma.investment.create({
    data: {
      userId: user.id,
      tickerName: 'BBAS3 (Banco do Brasil)',
      assetType: 'STOCKS',
      institution: 'XP Investimentos',
      quantity: 500,
      averagePrice: 24.50,
      currentPrice: 28.10,
      totalInvested: 12250.0,
    },
  });

  console.log('📈 Investimentos criados');

  // 9. Metas Financeiras
  await prisma.goal.create({
    data: {
      userId: user.id,
      title: 'Reserva de Emergência (6 meses)',
      targetAmount: 50000.0,
      currentAmount: 38500.0,
      targetDate: new Date(2026, 11, 31),
      color: '#10B981',
      icon: 'shield',
    },
  });

  await prisma.goal.create({
    data: {
      userId: user.id,
      title: 'Viagem Japão 2027',
      targetAmount: 30000.0,
      currentAmount: 12000.0,
      targetDate: new Date(2027, 4, 1),
      color: '#8B5CF6',
      icon: 'plane',
    },
  });

  console.log('🎯 Metas criadas');

  // 10. Alertas
  await prisma.alert.create({
    data: {
      userId: user.id,
      type: 'BILL_DUE',
      title: 'Fatura Nubank Próxima do Fechamento',
      message: 'Sua fatura Nubank fecha em 25/07 no valor estimado de R$ 1.850,00.',
    },
  });

  console.log('✅ Seed concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

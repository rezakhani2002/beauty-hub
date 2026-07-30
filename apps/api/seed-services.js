const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log('No tenant found!');
    return;
  }

  // Create a category
  const category = await prisma.serviceCategory.create({
    data: {
      tenantId: tenant.id,
      name: 'خدمات مو',
      sortOrder: 1
    }
  });

  console.log('Category created:', category.name);

  // Create some services
  const servicesData = [
    { name: 'کوتاهی مو', durationMinutes: 45, price: 250000, description: 'انواع کوتاهی ژورنالی' },
    { name: 'رنگ مو', durationMinutes: 120, price: 800000, description: 'رنگ و لایت حرفه‌ای' },
    { name: 'براشینگ', durationMinutes: 30, price: 150000, description: 'براشینگ مجلسی' }
  ];

  for (const s of servicesData) {
    await prisma.service.create({
      data: {
        tenantId: tenant.id,
        categoryId: category.id,
        name: s.name,
        description: s.description,
        durationMinutes: s.durationMinutes,
        price: s.price,
        isActive: true,
      }
    });
    console.log('Service created:', s.name);
  }

  console.log('Dummy services seeded successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());

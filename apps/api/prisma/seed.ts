import { PrismaClient, TenantType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Global Services...');

  // Categories
  const salonCategory = await prisma.globalServiceCategory.create({
    data: {
      name: 'خدمات سالن آرایشگاهی',
      type: TenantType.SALON,
      sortOrder: 1,
    },
  });

  const clinicCategory = await prisma.globalServiceCategory.create({
    data: {
      name: 'خدمات کلینیک پوست، مو و زیبایی',
      type: TenantType.CLINIC,
      sortOrder: 2,
    },
  });

  // Salon Services
  const salonServices = [
    'اکستنشن مو',
    'شینیون مو',
    'براشینگ مو',
    'رنگ و لایت',
    'میکاپ و گریم',
    'خدمات عروس (تماس بگیرید)',
    'ترمیم و یا کاشت ناخن دست',
    'ترمیم و یا کاشت ناخن پا',
    'پدیکور',
    'مانیکور',
    'کوتاهی مو',
    'اکستنشن و کاشت مژه',
    'ترمیم اکستنشن مژه',
  ];

  for (const name of salonServices) {
    await prisma.globalService.create({
      data: {
        name,
        categoryId: salonCategory.id,
      },
    });
  }

  // Clinic Services
  const clinicServices = [
    'فیشیال پوست',
    'مزوتراپی مو',
    'بوتاکس',
    'فیلر لب',
    'فیلر گونه',
    'لیزر موهای زائد',
    'میکرونیدلینگ',
    'پی‌آر‌پی (PRP)',
    'هایفوتراپی',
    'کربوکسی تراپی',
  ];

  for (const name of clinicServices) {
    await prisma.globalService.create({
      data: {
        name,
        categoryId: clinicCategory.id,
      },
    });
  }

  console.log('Database seeded successfully with Global Services!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fix() {
  // Find the single user
  const user = await prisma.user.findFirst({where: {role: 'CLIENT'}});
  if (!user) {
    console.log('No CLIENT user found');
    return;
  }

  console.log('Found user:', user.phone);

  // Create basic location hierarchy
  const province = await prisma.province.create({ data: { name: 'تهران' } });
  const city = await prisma.city.create({ data: { name: 'تهران', provinceId: province.id } });
  const district = await prisma.district.create({ data: { name: 'شمال', cityId: city.id } });
  const neighborhood = await prisma.neighborhood.create({ data: { name: 'ونک', districtId: district.id } });

  console.log('Created location hierarchy');

  // Create tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'سالن زیبایی رز',
      slug: 'rose',
      type: 'SALON',
      phone: '02188888888',
      address: 'تهران، میدان ونک، خیابان ونک، پلاک ۱',
      provinceId: province.id,
      cityId: city.id,
      districtId: district.id,
      neighborhoodId: neighborhood.id,
      ownerId: user.id
    }
  });

  console.log('Created tenant:', tenant.name);

  // Make user the receptionist for this tenant
  await prisma.user.update({
    where: { id: user.id },
    data: { role: 'RECEPTIONIST', tenantId: tenant.id }
  });

  console.log('Successfully fixed user role and created a default tenant!');
}

fix().catch(console.error).finally(() => prisma.$disconnect());

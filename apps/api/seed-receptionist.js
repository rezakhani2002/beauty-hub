const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  console.log('Users found:', users.length);
  
  if (users.length === 0) {
    console.log('No users found.');
    return;
  }

  // Get or create a tenant
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log('Creating a dummy tenant...');
    const province = await prisma.province.create({ data: { name: 'Tehran' } });
    const city = await prisma.city.create({ data: { name: 'Tehran', provinceId: province.id } });
    const district = await prisma.district.create({ data: { name: 'District 1', cityId: city.id } });
    const neighborhood = await prisma.neighborhood.create({ data: { name: 'Tajrish', districtId: district.id } });
    
    tenant = await prisma.tenant.create({
      data: {
        name: 'My Beauty Clinic',
        slug: 'my-beauty-clinic',
        type: 'CLINIC',
        phone: '02112345678',
        address: 'Tajrish Square',
        ownerId: users[0].id,
        provinceId: province.id,
        cityId: city.id,
        districtId: district.id,
        neighborhoodId: neighborhood.id,
        isVerified: true,
        isActive: true
      }
    });
  }

  // Update all users to be RECEPTIONIST and belong to the tenant
  for (const user of users) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        role: 'RECEPTIONIST',
        tenantId: tenant.id
      }
    });
    console.log(`Updated user ${user.phone} to RECEPTIONIST and assigned to tenant ${tenant.name}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { 
      phone: { in: ['09122877307', '+989122877307'] }
    },
    include: {
      ownedTenants: true,
      tenant: true
    }
  });

  console.log(JSON.stringify(users, null, 2));

  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: 'تندیس' } },
    include: { owner: true }
  });

  console.log('--- TENANT ---');
  console.log(JSON.stringify(tenant, null, 2));
}

main().finally(() => prisma.$disconnect());

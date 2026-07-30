const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const alborz = await prisma.province.findFirst({ where: { name: 'البرز' } });
  if (!alborz) return;
  const karaj = await prisma.city.findFirst({ where: { provinceId: alborz.id, name: 'کرج' } });
  if (!karaj) return;

  const tenants = await prisma.tenant.findMany({
    where: { cityId: karaj.id },
    include: {
      district: true,
      neighborhood: true
    }
  });

  console.log('Tenants in Karaj:');
  tenants.forEach(t => {
    console.log(`- ${t.name} (ID: ${t.id}) -> District: ${t.district?.name}, Neighborhood: ${t.neighborhood?.name}`);
  });
}

main().finally(() => prisma.$disconnect());

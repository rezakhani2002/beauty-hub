const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const alborz = await prisma.province.findFirst({ where: { name: 'البرز' } });
  if (!alborz) {
    console.log('البرز not found');
    return;
  }
  
  const karaj = await prisma.city.findFirst({ 
    where: { provinceId: alborz.id, name: 'کرج' },
    include: {
      districts: {
        include: {
          neighborhoods: true
        }
      }
    }
  });

  if (!karaj) {
    console.log('کرج not found');
    return;
  }

  console.log(`City: ${karaj.name}`);
  karaj.districts.forEach(d => {
    console.log(`  District: ${d.name}`);
    d.neighborhoods.forEach(n => {
      console.log(`    - ${n.name}`);
    });
  });
}

main().finally(() => prisma.$disconnect());

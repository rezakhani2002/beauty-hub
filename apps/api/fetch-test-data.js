const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  let province = await prisma.province.findFirst();
  if (!province) {
    province = await prisma.province.create({ data: { name: 'Tehran' } });
    let city = await prisma.city.create({ data: { name: 'Tehran', provinceId: province.id } });
    let district = await prisma.district.create({ data: { name: 'Region 1', cityId: city.id } });
    await prisma.neighborhood.create({ data: { name: 'Tajrish', districtId: district.id } });
  }

  let neighborhood = await prisma.neighborhood.findFirst({ include: { district: { include: { city: true } } } });

  let owner = await prisma.user.findFirst({ where: { role: 'TENANT_ADMIN' } });
  if (!owner) {
    owner = await prisma.user.create({
      data: { phone: '09000000000', firstName: 'Admin', lastName: 'Tenant', role: 'TENANT_ADMIN' }
    });
  }

  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: { 
        name: 'Test Salon', slug: 'test-salon', status: 'ACTIVE', type: 'SALON', phone: '02100000000', address: 'Street 1',
        province: { connect: { id: neighborhood.district.city.provinceId } },
        city: { connect: { id: neighborhood.district.cityId } },
        district: { connect: { id: neighborhood.districtId } },
        neighborhood: { connect: { id: neighborhood.id } },
        owner: { connect: { id: owner.id } }
      }
    });
  }

  let client = await prisma.user.findFirst({ where: { role: 'CLIENT' } });
  if (!client) {
    client = await prisma.user.create({
      data: { phone: '09120000000', firstName: 'Test', lastName: 'Client', role: 'CLIENT' }
    });
  }

  let globalService = await prisma.globalService.findFirst();
  
  let specialists = await prisma.specialistProfile.findMany({ include: { specialistServices: true } });
  if (specialists.length < 2) {
    for (let i = 1; i <= 2; i++) {
      let user = await prisma.user.create({
        data: { phone: `0922000000${i}`, firstName: `Spec${i}`, lastName: `Test`, role: 'SPECIALIST' }
      });
      await prisma.specialistProfile.create({
        data: {
          id: user.id,
          tenantId: tenant.id,
          specialistServices: {
            create: { serviceId: globalService.id, durationMinutes: 60, price: 100000 }
          },
          weeklySchedules: {
            create: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].map(day => ({
              dayOfWeek: day, startTime: '09:00', endTime: '18:00', isActive: true
            }))
          }
        }
      });
    }
    specialists = await prisma.specialistProfile.findMany({ include: { specialistServices: true } });
  }

  console.log(JSON.stringify({
    tenantId: tenant.id,
    specialist1Id: specialists[0].id,
    specialist2Id: specialists[1].id,
    serviceId: specialists[0].specialistServices[0].serviceId,
    clientId: client.id,
    clientPhone: client.phone,
  }, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());

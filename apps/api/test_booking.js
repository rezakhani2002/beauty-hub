require('dotenv').config();
const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

async function run() {
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findFirst({ where: { role: 'CLIENT' }});
    if (!user) return console.log('No client user found');

    const jwt = require('jsonwebtoken');
    const secret = process.env.JWT_ACCESS_SECRET || 'beautyhub_access_secret_key_12345';
    const token = jwt.sign({ sub: user.id, role: user.role, tenantId: user.tenantId }, secret, { expiresIn: '1d' });

    console.log('Using token:', token);
    
    // Find a valid specialist and service
    const tenant = await prisma.tenant.findFirst();
    const specService = await prisma.specialistService.findFirst({ include: { specialist: true } });
    
    const payload = {
      specialistId: specService.specialistId,
      serviceIds: [specService.serviceId],
      startTime: new Date().toISOString()
    };
    
    console.log('Sending payload:', payload);

    const res = await axios.post(`http://localhost:8080/api/appointments?tenantId=${tenant.id}`, payload, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Success:', res.data);
  } catch (err) {
    console.error('API Error:', err.response ? err.response.data : err.message);
  } finally {
    await prisma.$disconnect();
  }
}
run();

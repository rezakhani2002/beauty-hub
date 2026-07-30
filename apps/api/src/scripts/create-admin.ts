import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@beautyhub/shared';
import * as readline from 'readline';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const prisma = app.get(PrismaService);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (query: string): Promise<string> =>
    new Promise((resolve) => rl.question(query, resolve));

  console.log('=== BeautyHub Super Admin Setup ===');
  const phone = await question('Enter Super Admin Phone Number (e.g., 09123456789): ');
  const firstName = await question('Enter First Name: ');
  const lastName = await question('Enter Last Name: ');

  try {
    // Check if user already exists
    let user = await prisma.user.findUnique({ where: { phone } });

    if (user) {
      console.log('User already exists. Elevating role to SUPER_ADMIN...');
      await prisma.user.update({
        where: { id: user.id },
        data: { role: UserRole.SUPER_ADMIN },
      });
    } else {
      console.log('Creating new SUPER_ADMIN user...');
      user = await prisma.user.create({
        data: {
          phone,
          firstName,
          lastName,
          role: UserRole.SUPER_ADMIN,
          isActive: true,
        },
      });
    }

    console.log('\n✅ Super Admin created successfully!');
    console.log(`Phone: ${user.phone}`);
    console.log(`Role: ${user.role}`);
    console.log(`ID: ${user.id}`);
    console.log('They can now log in via OTP.');
  } catch (error) {
    console.error('❌ Failed to create Super Admin:', error);
  } finally {
    rl.close();
    await app.close();
  }
}

bootstrap();

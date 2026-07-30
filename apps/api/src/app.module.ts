import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { LocationModule } from './modules/location/location.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { ServiceCatalogModule } from './modules/service-catalog/service-catalog.module';
import { SpecialistModule } from './modules/specialist/specialist.module';
import { BookingModule } from './modules/booking/booking.module';
import { PaymentModule } from './modules/payment/payment.module';
import { SmsJobModule } from './modules/sms-jobs/sms-job.module';
import { HealthController } from './health.controller';
import { ClientsModule } from './modules/clients/clients.module';

@Module({
  imports: [
    // Load .env from project root
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
    }),

    // Redis-backed job queue
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get<string>('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
        },
      }),
    }),

    // Database connection
    PrismaModule,

    // Feature Modules
    AuthModule,
    LocationModule,
    TenantModule,
    ServiceCatalogModule,
    SpecialistModule,
    BookingModule,
    PaymentModule,
    SmsJobModule,
    ClientsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

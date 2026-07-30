import { Module } from '@nestjs/common';
import { BookingController } from './booking.controller';
import { BookingService } from './booking.service';
import { SpecialistModule } from '../specialist/specialist.module';
import { SmsJobModule } from '../sms-jobs/sms-job.module';

@Module({
  imports: [SpecialistModule, SmsJobModule],
  controllers: [BookingController],
  providers: [BookingService],
  exports: [BookingService],
})
export class BookingModule {}

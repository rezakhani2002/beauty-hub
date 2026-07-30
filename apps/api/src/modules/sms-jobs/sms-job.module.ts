import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { SmsJobProcessor } from './sms-job.processor';
import { SmsJobService } from './sms-job.service';
import { SmsModule } from '../sms/sms.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'sms',
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    }),
    SmsModule,
  ],
  providers: [SmsJobProcessor, SmsJobService],
  exports: [SmsJobService],
})
export class SmsJobModule {}

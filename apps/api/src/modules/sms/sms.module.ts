import { Module } from '@nestjs/common';
import { SmsService } from './sms.service';
import { MockSmsProvider } from './providers/mock.provider';

@Module({
  providers: [
    {
      provide: 'ISmsProvider',
      useClass: MockSmsProvider, // We'll swap this with real provider based on env later
    },
    SmsService,
  ],
  exports: [SmsService],
})
export class SmsModule {}

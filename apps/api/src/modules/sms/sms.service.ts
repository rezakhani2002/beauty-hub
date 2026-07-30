import { Inject, Injectable, Logger } from '@nestjs/common';
import { ISmsProvider } from './providers/sms.provider.interface';
import { PrismaService } from '@/prisma/prisma.service';
import { SmsType, SmsStatus } from '@beautyhub/shared';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(
    @Inject('ISmsProvider') private readonly smsProvider: ISmsProvider,
    private readonly prisma: PrismaService,
  ) {}

  async sendOtp(phone: string, code: string): Promise<boolean> {
    try {
      const success = await this.smsProvider.sendOtp(phone, code);
      
      // Log to database
      await this.prisma.smsLog.create({
        data: {
          phone,
          type: SmsType.OTP,
          content: `کد تایید شما: ${code}`,
          status: success ? SmsStatus.SENT : SmsStatus.FAILED,
          sentAt: success ? new Date() : null,
        },
      });

      return success;
    } catch (error) {
      this.logger.error(`Failed to send OTP to ${phone}`, error);
      
      await this.prisma.smsLog.create({
        data: {
          phone,
          type: SmsType.OTP,
          content: `کد تایید شما: ${code}`,
          status: SmsStatus.FAILED,
          providerResponse: error instanceof Error ? { error: error.message } : { error: String(error) },
        },
      });
      return false;
    }
  }

  // Other methods (sendReminder, sendPostCare) will be implemented during Milestone 7 (SMS Automation)
}

import { Injectable, Logger } from '@nestjs/common';
import { ISmsProvider } from './sms.provider.interface';

@Injectable()
export class MockSmsProvider implements ISmsProvider {
  private readonly logger = new Logger(MockSmsProvider.name);

  async sendOtp(phone: string, code: string): Promise<boolean> {
    this.logger.log(`\n\n===========================================`);
    this.logger.log(`📱 MOCK SMS TO: ${phone}`);
    this.logger.log(`🔑 OTP CODE: ${code}`);
    this.logger.log(`===========================================\n`);
    return true;
  }

  async sendReminder(phone: string, templateData: Record<string, any>): Promise<boolean> {
    this.logger.log(`\n\n===========================================`);
    this.logger.log(`📱 MOCK REMINDER TO: ${phone}`);
    this.logger.log(`DATA: ${JSON.stringify(templateData)}`);
    this.logger.log(`===========================================\n`);
    return true;
  }

  async sendPostCare(phone: string, templateData: Record<string, any>): Promise<boolean> {
    this.logger.log(`\n\n===========================================`);
    this.logger.log(`📱 MOCK POST-CARE TO: ${phone}`);
    this.logger.log(`DATA: ${JSON.stringify(templateData)}`);
    this.logger.log(`===========================================\n`);
    return true;
  }
}

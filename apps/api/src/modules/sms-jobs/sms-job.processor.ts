import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { SmsService } from '../sms/sms.service';
import { PrismaService } from '@/prisma/prisma.service';
import { SmsType, SmsStatus } from '@beautyhub/shared';

export interface ReminderJobData {
  appointmentId: string;
  tenantId: string;
  phone: string;
  clientName: string;
  specialistName: string;
  serviceName: string;
  startTime: string;
  tenantName: string;
}

export interface PostCareJobData {
  appointmentId: string;
  tenantId: string;
  phone: string;
  clientName: string;
  serviceName: string;
  postCareInstructions: string;
  tenantName: string;
}

@Processor('sms')
export class SmsJobProcessor {
  private readonly logger = new Logger(SmsJobProcessor.name);

  constructor(
    private readonly smsService: SmsService,
    private readonly prisma: PrismaService,
  ) {}

  @Process('reminder')
  async handleReminder(job: Job<ReminderJobData>) {
    const { phone, clientName, specialistName, serviceName, startTime, tenantName, tenantId } = job.data;

    this.logger.log(`Processing reminder for ${clientName} at ${tenantName}`);

    const formattedTime = new Date(startTime).toLocaleString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      calendar: 'persian',
    });

    const content = `${clientName} عزیز، نوبت شما در ${tenantName} فردا ساعت ${formattedTime} با ${specialistName} (${serviceName}) می‌باشد. لغو: پاسخ ۱`;

    try {
      // Use the SMS provider's sendReminder method
      const sent = await this.smsService.sendOtp(phone, content); // Reusing sendOtp channel for MVP

      await this.prisma.smsLog.create({
        data: {
          tenantId,
          phone,
          type: SmsType.REMINDER,
          content,
          status: sent ? SmsStatus.SENT : SmsStatus.FAILED,
          sentAt: sent ? new Date() : null,
        },
      });

      this.logger.log(`Reminder sent to ${phone}: ${sent ? 'SUCCESS' : 'FAILED'}`);
    } catch (error) {
      this.logger.error(`Reminder failed for ${phone}`, error);

      await this.prisma.smsLog.create({
        data: {
          tenantId,
          phone,
          type: SmsType.REMINDER,
          content,
          status: SmsStatus.FAILED,
          providerResponse: error instanceof Error ? { error: error.message } : { error: String(error) },
        },
      });

      throw error; // Rethrow for Bull retry mechanism
    }
  }

  @Process('post-care')
  async handlePostCare(job: Job<PostCareJobData>) {
    const { phone, clientName, serviceName, postCareInstructions, tenantName, tenantId } = job.data;

    this.logger.log(`Processing post-care SMS for ${clientName} at ${tenantName}`);

    const content = `${clientName} عزیز، از مراجعه شما به ${tenantName} سپاسگزاریم.\n\nمراقبت‌های بعد از ${serviceName}:\n${postCareInstructions}`;

    try {
      const sent = await this.smsService.sendOtp(phone, content);

      await this.prisma.smsLog.create({
        data: {
          tenantId,
          phone,
          type: SmsType.POST_CARE,
          content,
          status: sent ? SmsStatus.SENT : SmsStatus.FAILED,
          sentAt: sent ? new Date() : null,
        },
      });

      this.logger.log(`Post-care SMS sent to ${phone}: ${sent ? 'SUCCESS' : 'FAILED'}`);
    } catch (error) {
      this.logger.error(`Post-care SMS failed for ${phone}`, error);

      await this.prisma.smsLog.create({
        data: {
          tenantId,
          phone,
          type: SmsType.POST_CARE,
          content,
          status: SmsStatus.FAILED,
          providerResponse: error instanceof Error ? { error: error.message } : { error: String(error) },
        },
      });

      throw error;
    }
  }
}

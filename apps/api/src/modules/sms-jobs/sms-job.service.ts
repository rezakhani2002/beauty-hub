import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '@/prisma/prisma.service';
import { REMINDER_HOURS_BEFORE } from '@beautyhub/shared';
import { ReminderJobData, PostCareJobData } from './sms-job.processor';

@Injectable()
export class SmsJobService {
  private readonly logger = new Logger(SmsJobService.name);

  constructor(
    @InjectQueue('sms') private readonly smsQueue: Queue,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Schedule a reminder SMS for an appointment.
   * Fires REMINDER_HOURS_BEFORE (24h) before the appointment start time.
   */
  async scheduleReminder(appointmentId: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        client: { select: { phone: true, firstName: true, lastName: true } },
        specialist: {
          include: { user: { select: { firstName: true, lastName: true } } },
        },
        services: {
          include: { service: { include: { globalService: { select: { name: true } } } } },
          orderBy: { sortOrder: 'asc' },
          take: 1,
        },
        tenant: { select: { name: true, id: true } },
      },
    });

    if (!appointment) return;

    const reminderTime = new Date(appointment.startTime);
    reminderTime.setHours(reminderTime.getHours() - REMINDER_HOURS_BEFORE);

    const delay = reminderTime.getTime() - Date.now();
    if (delay <= 0) {
      this.logger.warn(`Skipping reminder for ${appointmentId}: appointment is less than ${REMINDER_HOURS_BEFORE}h away`);
      return;
    }

    const jobData: ReminderJobData = {
      appointmentId: appointment.id,
      tenantId: appointment.tenant.id,
      phone: appointment.client.phone,
      clientName: `${appointment.client.firstName || ''} ${appointment.client.lastName || ''}`.trim(),
      specialistName: `${appointment.specialist.user.firstName || ''} ${appointment.specialist.user.lastName || ''}`.trim(),
      serviceName: appointment.services[0]?.service.globalService.name || 'خدمت',
      startTime: appointment.startTime.toISOString(),
      tenantName: appointment.tenant.name,
    };

    await this.smsQueue.add('reminder', jobData, {
      delay,
      jobId: `reminder-${appointmentId}`,
    });

    this.logger.log(`Scheduled reminder for ${appointmentId} in ${Math.round(delay / 60000)} minutes`);
  }

  /** Cancel a scheduled reminder (e.g., when appointment is cancelled) */
  async cancelReminder(appointmentId: string) {
    const job = await this.smsQueue.getJob(`reminder-${appointmentId}`);
    if (job) {
      await job.remove();
      this.logger.log(`Cancelled reminder for ${appointmentId}`);
    }
  }

  /**
   * Schedule a post-care SMS to be sent after the appointment is completed.
   * Sent 2 hours after the appointment ends.
   */
  async schedulePostCare(appointmentId: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        client: { select: { phone: true, firstName: true, lastName: true } },
        services: {
          include: {
            service: {
              select: { postCareInstructions: true, globalService: { select: { name: true } } },
            },
          },
        },
        tenant: { select: { name: true, id: true } },
      },
    });

    if (!appointment) return;

    // Find the first service that has post-care instructions
    const serviceWithInstructions = appointment.services.find(
      (s) => s.service.postCareInstructions,
    );

    if (!serviceWithInstructions) {
      this.logger.log(`No post-care instructions for ${appointmentId}, skipping`);
      return;
    }

    const jobData: PostCareJobData = {
      appointmentId: appointment.id,
      tenantId: appointment.tenant.id,
      phone: appointment.client.phone,
      clientName: `${appointment.client.firstName || ''} ${appointment.client.lastName || ''}`.trim(),
      serviceName: serviceWithInstructions.service.globalService.name,
      postCareInstructions: serviceWithInstructions.service.postCareInstructions!,
      tenantName: appointment.tenant.name,
    };

    // Send 2 hours after completion
    const delay = 2 * 60 * 60 * 1000;

    await this.smsQueue.add('post-care', jobData, {
      delay,
      jobId: `post-care-${appointmentId}`,
    });

    this.logger.log(`Scheduled post-care SMS for ${appointmentId} in 2 hours`);
  }
}

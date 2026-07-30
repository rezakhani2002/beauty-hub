import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { PaymentMethod, AppointmentStatus } from '@beautyhub/shared';

@Injectable()
export class PaymentService {
  constructor(private readonly prisma: PrismaService) {}

  /** Record payment for a completed appointment */
  async recordPayment(
    tenantId: string,
    appointmentId: string,
    amount: number,
    paymentMethod: PaymentMethod,
  ) {
    // 1. Validate appointment
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
    });
    if (!appointment) {
      throw new NotFoundException('نوبت یافت نشد');
    }
    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException('فقط نوبت‌های تکمیل‌شده قابل پرداخت هستند');
    }

    // 2. Check duplicate payment
    const existing = await this.prisma.payment.findUnique({
      where: { appointmentId },
    });
    if (existing) {
      throw new BadRequestException('پرداخت قبلاً ثبت شده است');
    }

    // 3. Record payment
    return this.prisma.payment.create({
      data: {
        tenantId,
        appointmentId,
        amount,
        paymentMethod,
        paidAt: new Date(),
      },
      include: {
        appointment: {
          select: {
            id: true,
            totalPrice: true,
            client: { select: { firstName: true, lastName: true, phone: true } },
          },
        },
      },
    });
  }

  /** Get daily receipts summary */
  async getDailyReceipts(tenantId: string, date: string) {
    const dayStart = new Date(`${date}T00:00:00Z`);
    const dayEnd = new Date(`${date}T23:59:59Z`);

    const payments = await this.prisma.payment.findMany({
      where: {
        tenantId,
        paidAt: { gte: dayStart, lte: dayEnd },
      },
      include: {
        appointment: {
          select: {
            id: true,
            client: { select: { firstName: true, lastName: true } },
            specialist: {
              include: { user: { select: { firstName: true, lastName: true } } },
            },
            services: {
              include: { service: { include: { globalService: { select: { name: true } } } } },
            },
          },
        },
      },
      orderBy: { paidAt: 'asc' },
    });

    const cashTotal = payments
      .filter((p) => p.paymentMethod === 'CASH')
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const cardTotal = payments
      .filter((p) => p.paymentMethod === 'CARD')
      .reduce((sum, p) => sum + Number(p.amount), 0);

    return {
      date,
      totalAmount: cashTotal + cardTotal,
      cashAmount: cashTotal,
      cardAmount: cardTotal,
      appointmentCount: payments.length,
      payments,
    };
  }
}

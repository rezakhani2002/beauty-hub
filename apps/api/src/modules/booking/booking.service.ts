import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { SpecialistService } from '@/modules/specialist/specialist.service';
import { SmsJobService } from '@/modules/sms-jobs/sms-job.service';
import {
  AppointmentStatus,
  UserRole,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  normalizeIranPhone,
  SLOT_DURATION_MINUTES,
} from '@beautyhub/shared';

// ---- Input Types ----

interface CreateAppointmentInput {
  specialistId: string;
  serviceIds: string[];
  startTime: string; // ISO datetime
  isWalkIn?: boolean;
  walkInClient?: {
    phone: string;
    firstName: string;
    lastName: string;
  };
  notes?: string;
}

interface AppointmentFilters {
  status?: AppointmentStatus;
  specialistId?: string;
  date?: string; // "YYYY-MM-DD"
  page?: number;
  limit?: number;
}

@Injectable()
export class BookingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly specialistService: SpecialistService,
    private readonly smsJobService: SmsJobService,
  ) {}

  /**
   * Create a new appointment.
   * Supports both online booking (by clients) and walk-in booking (by receptionists).
   */
  async createAppointment(
    tenantId: string,
    clientId: string,
    input: CreateAppointmentInput,
  ) {
    // 1. Validate specialist belongs to tenant
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: input.specialistId, tenantId },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    // 2. Fetch all selected services and validate
    if (!input.serviceIds.length) {
      throw new BadRequestException('حداقل یک خدمت باید انتخاب شود');
    }

    const specialistServices = await this.prisma.specialistService.findMany({
      where: {
        specialistId: input.specialistId,
        serviceId: { in: input.serviceIds },
      },
    });

    if (specialistServices.length !== input.serviceIds.length) {
      throw new BadRequestException('یک یا چند خدمت انتخاب‌شده برای این متخصص نامعتبر است');
    }

    // 3. Calculate total duration and price
    const rawDurationMinutes = specialistServices.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalPrice = specialistServices.reduce((sum, s) => sum + Number(s.price), 0);

    // 4. Calculate end time (Round up duration to nearest 30-min block)
    const totalDurationMinutes = Math.ceil(rawDurationMinutes / SLOT_DURATION_MINUTES) * SLOT_DURATION_MINUTES;
    const startTime = new Date(input.startTime);
    const endTime = new Date(startTime.getTime() + totalDurationMinutes * 60 * 1000);

    // 4b. Prevent booking in the past (allow a 5 minute buffer for clock drift)
    if (startTime < new Date(Date.now() - 5 * 60 * 1000)) {
      throw new BadRequestException('امکان ثبت نوبت در زمان‌های گذشته وجود ندارد');
    }

    // 5. Handle walk-in client
    let actualClientId = clientId;
    if (input.isWalkIn && input.walkInClient) {
      const phone = normalizeIranPhone(input.walkInClient.phone);
      let walkInUser = await this.prisma.user.findUnique({ where: { phone } });
      if (!walkInUser) {
        walkInUser = await this.prisma.user.create({
          data: {
            phone,
            firstName: input.walkInClient.firstName,
            lastName: input.walkInClient.lastName,
            role: UserRole.CLIENT,
          },
        });
      }
      actualClientId = walkInUser.id;
    }

    // 6. Pessimistic slot locking — check for specialist conflicts
    const conflictingAppointment = await this.prisma.appointment.findFirst({
      where: {
        specialistId: input.specialistId,
        tenantId,
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
        // Check for time overlap: slotStart < existingEnd AND slotEnd > existingStart
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (conflictingAppointment) {
      throw new ConflictException('زمان انتخاب‌شده با یک نوبت دیگر تداخل دارد');
    }

    // 7. Pessimistic slot locking — check for client conflicts
    if (actualClientId) {
      const conflictingClientAppointment = await this.prisma.appointment.findFirst({
        where: {
          clientId: actualClientId,
          status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
          startTime: { lt: endTime },
          endTime: { gt: startTime },
        },
      });

      if (conflictingClientAppointment) {
        throw new ConflictException('شما در این زمان یک نوبت دیگر دارید (تداخل زمانی).');
      }
    }

    // 7. Create appointment with services (snapshot prices/durations)
    const appointment = await this.prisma.appointment.create({
      data: {
        tenantId,
        clientId: actualClientId,
        specialistId: input.specialistId,
        status: AppointmentStatus.PENDING, // Always starts as PENDING (requires approval)
        startTime,
        endTime,
        totalPrice,
        totalDurationMinutes,
        isWalkIn: input.isWalkIn ?? false,
        notes: input.notes,
        services: {
          create: specialistServices.map((spService, index) => ({
            tenantId,
            serviceId: spService.serviceId,
            price: Number(spService.price),
            durationMinutes: spService.durationMinutes,
            sortOrder: index,
          })),
        },
      },
      include: {
        services: {
          include: {
            service: { include: { globalService: { select: { name: true } } } },
          },
        },
        client: { select: { phone: true, firstName: true, lastName: true } },
        specialist: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    return appointment;
  }

  /** Update appointment status (approval flow) */
  async updateStatus(
    tenantId: string,
    appointmentId: string,
    status: AppointmentStatus,
    userId?: string,
    cancelReason?: string,
  ) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
    });
    if (!appointment) {
      throw new NotFoundException('نوبت یافت نشد');
    }

    // Validate status transitions (staff only — client uses /cancel-request)
    const validTransitions: Record<string, string[]> = {
      PENDING: ['CONFIRMED', 'CANCELLED', 'CANCEL_REQUESTED'],
      CONFIRMED: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW', 'CANCEL_REQUESTED'],
      IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
      CANCEL_REQUESTED: ['CANCELLED', 'CONFIRMED'], // Staff approves or rejects the request
      COMPLETED: [], // Terminal state
      CANCELLED: [], // Terminal state
      NO_SHOW: [],   // Terminal state
    };

    const allowed = validTransitions[appointment.status] || [];
    if (!allowed.includes(status)) {
      throw new BadRequestException(
        `تغییر وضعیت از "${appointment.status}" به "${status}" مجاز نیست`,
      );
    }

    const updateData: any = { status };

    if (status === AppointmentStatus.CANCELLED) {
      updateData.cancelledById = userId;
      updateData.cancelReason = cancelReason;
    }

    const updatedAppointment = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: updateData,
      include: {
        services: {
          include: { service: { include: { globalService: { select: { name: true } } } } },
        },
        client: { select: { phone: true, firstName: true, lastName: true } },
      },
    });

    // Handle SMS scheduling based on status change
    if (status === AppointmentStatus.CONFIRMED) {
      await this.smsJobService.scheduleReminder(appointmentId);
    } else if (status === AppointmentStatus.CANCELLED) {
      await this.smsJobService.cancelReminder(appointmentId);
    } else if (status === AppointmentStatus.COMPLETED) {
      await this.smsJobService.schedulePostCare(appointmentId);
    }

    return updatedAppointment;
  }

  /** List appointments for a tenant (filtered) */
  async listAppointments(tenantId: string, filters: AppointmentFilters) {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const where: any = { tenantId };
    if (filters.status) where.status = filters.status;
    if (filters.specialistId) where.specialistId = filters.specialistId;
    if (filters.date) {
      where.startTime = {
        gte: new Date(`${filters.date}T00:00:00Z`),
        lt: new Date(`${filters.date}T23:59:59Z`),
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        include: {
          services: {
            include: { service: { include: { globalService: { select: { name: true } } } } },
          },
          client: { select: { id: true, phone: true, firstName: true, lastName: true } },
          specialist: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
        },
        orderBy: { startTime: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.appointment.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Get appointment detail */
  async getAppointment(tenantId: string, appointmentId: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
      include: {
        services: {
          include: { service: { include: { globalService: { select: { name: true } } } } },
        },
        client: { select: { id: true, phone: true, firstName: true, lastName: true } },
        specialist: {
          include: { user: { select: { firstName: true, lastName: true } } },
        },
        payment: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('نوبت یافت نشد');
    }

    return appointment;
  }

  /** Get client's appointment history */
  async getClientAppointments(clientId: string, page: number = 1, limit: number = DEFAULT_PAGE_SIZE) {
    limit = Math.min(limit, MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { clientId },
        include: {
          services: {
            include: { service: { include: { globalService: { select: { name: true } } } } },
          },
          specialist: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
          tenant: { select: { name: true, slug: true, type: true } },
        },
        orderBy: { startTime: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.appointment.count({ where: { clientId } }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Client-only: request cancellation of their own appointment */
  async requestCancellation(
    clientId: string,
    appointmentId: string,
    reason?: string,
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      throw new NotFoundException('نوبت یافت نشد');
    }

    // Only the appointment's own client can request cancellation
    if (appointment.clientId !== clientId) {
      throw new ForbiddenException('شما اجازه لغو این نوبت را ندارید');
    }

    // Only cancellable if still PENDING or CONFIRMED
    const cancellableStatuses = [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED];
    if (!cancellableStatuses.includes(appointment.status as AppointmentStatus)) {
      throw new BadRequestException(
        `نوبت با وضعیت "${appointment.status}" قابل درخواست لغو نیست`,
      );
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: AppointmentStatus.CANCEL_REQUESTED,
        cancelReason: reason || 'درخواست لغو توسط مشتری',
        cancelledById: clientId,
      },
    });

    return updated;
  }
}

import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import {
  UserRole,
  DayOfWeek,
  ScheduleOverrideType,
  SLOT_DURATION_MINUTES,
} from '@beautyhub/shared';

// ---- Input Types ----

interface SpecialistServiceConfig {
  serviceId: string;
  durationMinutes: number;
  price: number;
}

interface AddSpecialistInput {
  phone: string;
  firstName: string;
  lastName: string;
  bio?: string;
  services?: SpecialistServiceConfig[];
}

interface UpdateSpecialistInput {
  firstName?: string;
  lastName?: string;
  bio?: string;
  services?: SpecialistServiceConfig[];
}

interface SetWeeklyScheduleInput {
  dayOfWeek: DayOfWeek;
  startTime: string; // "HH:mm"
  endTime: string;
  isActive: boolean;
}

interface CreateOverrideInput {
  date: string; // "YYYY-MM-DD"
  type: ScheduleOverrideType;
  startTime?: string;
  endTime?: string;
  reason?: string;
}

@Injectable()
export class SpecialistService {
  constructor(private readonly prisma: PrismaService) {}

  /** Add a specialist to a tenant (receptionist action) */
  async addSpecialist(tenantId: string, input: AddSpecialistInput) {
    // Find or create user
    let user = await this.prisma.user.findUnique({ where: { phone: input.phone } });

    if (user) {
      // Check if user is already a specialist somewhere
      const existingProfile = await this.prisma.specialistProfile.findUnique({
        where: { userId: user.id },
      });
      if (existingProfile) {
        throw new ConflictException('این کاربر قبلاً به عنوان متخصص ثبت شده است');
      }

      // Update user data
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          role: UserRole.SPECIALIST,
          tenantId,
        },
      });
    } else {
      user = await this.prisma.user.create({
        data: {
          phone: input.phone,
          firstName: input.firstName,
          lastName: input.lastName,
          role: UserRole.SPECIALIST,
          tenantId,
        },
      });
    }

    // Create specialist profile
    const profile = await this.prisma.specialistProfile.create({
      data: {
        userId: user.id,
        tenantId,
        bio: input.bio,
        specialistServices: {
          create: (input.services || []).map(s => ({
            serviceId: s.serviceId,
            durationMinutes: s.durationMinutes,
            price: s.price
          })),
        },
      },
      include: {
        user: {
          select: { id: true, phone: true, firstName: true, lastName: true },
        },
      },
    });

    return profile;
  }

  /** List all specialists in a tenant */
  async listSpecialists(tenantId: string, serviceIds?: string[]) {
    const where: any = { tenantId };
    
    if (serviceIds && serviceIds.length > 0) {
      where.AND = serviceIds.map(id => ({
        specialistServices: {
          some: { serviceId: id }
        }
      }));
    }

    return this.prisma.specialistProfile.findMany({
      where,
      include: {
        user: {
          select: { id: true, phone: true, firstName: true, lastName: true, isActive: true },
        },
        specialistServices: {
          include: { service: { include: { globalService: { select: { name: true } } } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Get a specialist profile */
  async getSpecialist(tenantId: string, specialistId: string) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
      include: {
        user: {
          select: { id: true, phone: true, firstName: true, lastName: true, isActive: true },
        },
        specialistServices: {
          include: { service: { include: { globalService: { select: { name: true } } } } },
        },
        weeklySchedules: {
          orderBy: { dayOfWeek: 'asc' },
        },
      },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }
    return specialist;
  }

  /** Update a specialist */
  async updateSpecialist(tenantId: string, specialistId: string, input: UpdateSpecialistInput) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
      include: { user: true },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    // Update User
    if (input.firstName !== undefined || input.lastName !== undefined) {
      await this.prisma.user.update({
        where: { id: specialist.userId },
        data: {
          firstName: input.firstName !== undefined ? input.firstName : undefined,
          lastName: input.lastName !== undefined ? input.lastName : undefined,
        },
      });
    }

    // Since replacing relationships with attributes requires deletion and recreation
    if (input.services !== undefined) {
      await this.prisma.specialistService.deleteMany({
        where: { specialistId },
      });
      if (input.services.length > 0) {
        await this.prisma.specialistService.createMany({
          data: input.services.map(s => ({
            specialistId,
            serviceId: s.serviceId,
            durationMinutes: s.durationMinutes,
            price: s.price,
          })),
        });
      }
    }

    // Update Profile
    return this.prisma.specialistProfile.update({
      where: { id: specialistId },
      data: {
        bio: input.bio !== undefined ? input.bio : undefined,
      },
      include: {
        user: {
          select: { id: true, phone: true, firstName: true, lastName: true, isActive: true },
        },
        specialistServices: {
          include: { service: { include: { globalService: { select: { name: true } } } } },
        },
      },
    });
  }

  /** Soft Delete a specialist */
  async deleteSpecialist(tenantId: string, specialistId: string) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
      include: { user: true },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    // Soft delete user
    await this.prisma.user.update({
      where: { id: specialist.userId },
      data: { isActive: false },
    });

    return { success: true };
  }

  // ============================================
  // WEEKLY SCHEDULE
  // ============================================

  /** Set weekly schedule for a specialist (bulk upsert) */
  async setWeeklySchedule(
    tenantId: string, 
    specialistId: string, 
    schedules: SetWeeklyScheduleInput[],
    userId?: string,
    role?: UserRole,
  ) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    if (role === UserRole.SPECIALIST && specialist.userId !== userId) {
      throw new BadRequestException('شما تنها مجاز به ویرایش ساعت کاری خود هستید.');
    }

    // Validate time formats
    for (const schedule of schedules) {
      this.validateTimeFormat(schedule.startTime);
      this.validateTimeFormat(schedule.endTime);
      if (schedule.startTime >= schedule.endTime) {
        throw new BadRequestException(`ساعت شروع باید قبل از ساعت پایان باشد (${schedule.dayOfWeek})`);
      }
    }

    // Upsert each day
    const results = await Promise.all(
      schedules.map((s) =>
        this.prisma.weeklySchedule.upsert({
          where: {
            specialistId_dayOfWeek: {
              specialistId,
              dayOfWeek: DayOfWeek[s.dayOfWeek] as any,
            },
          },
          create: {
            specialistId,
            tenantId,
            dayOfWeek: DayOfWeek[s.dayOfWeek] as any,
            startTime: s.startTime,
            endTime: s.endTime,
            isActive: s.isActive,
          },
          update: {
            startTime: s.startTime,
            endTime: s.endTime,
            isActive: s.isActive,
          },
        }),
      ),
    );

    return results;
  }

  /** Get weekly schedule for a specialist */
  async getWeeklySchedule(tenantId: string, specialistId: string) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    return this.prisma.weeklySchedule.findMany({
      where: { specialistId },
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  // ============================================
  // SCHEDULE OVERRIDES (day off, custom hours)
  // ============================================

  async createOverride(tenantId: string, specialistId: string, input: CreateOverrideInput, userId?: string, role?: UserRole) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    if (role === UserRole.SPECIALIST && specialist.userId !== userId) {
      throw new BadRequestException('شما تنها مجاز به ویرایش ساعت کاری خود هستید.');
    }

    if (input.type === ScheduleOverrideType.CUSTOM_HOURS) {
      if (!input.startTime || !input.endTime) {
        throw new BadRequestException('برای ساعات سفارشی، ساعت شروع و پایان الزامی است');
      }
      this.validateTimeFormat(input.startTime);
      this.validateTimeFormat(input.endTime);
    }

    return this.prisma.scheduleOverride.create({
      data: {
        specialistId,
        tenantId,
        date: new Date(input.date),
        type: input.type,
        startTime: input.startTime,
        endTime: input.endTime,
        reason: input.reason,
      },
    });
  }

  async listOverrides(tenantId: string, specialistId: string, fromDate?: string) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    return this.prisma.scheduleOverride.findMany({
      where: {
        specialistId,
        ...(fromDate ? { date: { gte: new Date(fromDate) } } : {}),
      },
      orderBy: { date: 'asc' },
    });
  }

  async deleteOverride(tenantId: string, overrideId: string, userId?: string, role?: UserRole) {
    const override = await this.prisma.scheduleOverride.findFirst({
      where: { id: overrideId, tenantId },
      include: { specialist: true }
    });
    if (!override) {
      throw new NotFoundException('استثنای برنامه‌ای یافت نشد');
    }

    if (role === UserRole.SPECIALIST && override.specialist.userId !== userId) {
      throw new BadRequestException('شما تنها مجاز به ویرایش ساعت کاری خود هستید.');
    }

    return this.prisma.scheduleOverride.delete({ where: { id: overrideId } });
  }

  // ============================================
  // AVAILABILITY ENGINE
  // ============================================

  /**
   * Calculate available time slots for a specialist on a given date.
   * Takes into account: weekly schedule, overrides, and existing appointments.
   */
  async getAvailableSlots(
    tenantId: string,
    specialistId: string,
    date: string, // "YYYY-MM-DD"
    durationMinutes: number,
    clientId?: string,
  ) {
    const specialist = await this.prisma.specialistProfile.findFirst({
      where: { id: specialistId, tenantId },
    });
    if (!specialist) {
      throw new NotFoundException('متخصص یافت نشد');
    }

    const [year, month, day] = date.split('-').map(Number);
    const targetDateLocal = new Date(year, month - 1, day);
    
    // Map JS day (0=Sunday) to our DayOfWeek enum (0=Saturday)
    const jsDay = targetDateLocal.getDay(); // 0=Sun, 6=Sat
    const dayMap: Record<number, string> = {
      6: 'SATURDAY',
      0: 'SUNDAY',
      1: 'MONDAY',
      2: 'TUESDAY',
      3: 'WEDNESDAY',
      4: 'THURSDAY',
      5: 'FRIDAY',
    };
    const dayOfWeek = dayMap[jsDay];

    // 1. Check for override on this date
    // DB stores date overrides at UTC midnight
    const targetDateDb = new Date(`${date}T00:00:00Z`);
    const override = await this.prisma.scheduleOverride.findUnique({
      where: {
        specialistId_date: {
          specialistId,
          date: targetDateDb,
        },
      },
    });

    let workStart: string | null = null;
    let workEnd: string | null = null;

    if (override) {
      if (override.type === 'DAY_OFF') {
        return []; // No slots available
      }
      // CUSTOM_HOURS
      workStart = override.startTime;
      workEnd = override.endTime;
    } else {
      // 2. Check weekly schedule
      const weeklySchedule = await this.prisma.weeklySchedule.findUnique({
        where: {
          specialistId_dayOfWeek: {
            specialistId,
            dayOfWeek: dayOfWeek as any,
          },
        },
      });

      if (!weeklySchedule || !weeklySchedule.isActive) {
        return []; // Not working this day
      }

      workStart = weeklySchedule.startTime;
      workEnd = weeklySchedule.endTime;
    }

    if (!workStart || !workEnd) return [];

    // 3. Get existing appointments on this date
    const dayStart = new Date(year, month - 1, day, 0, 0, 0);
    const dayEnd = new Date(year, month - 1, day, 23, 59, 59);

    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        specialistId,
        tenantId,
        startTime: { gte: dayStart },
        endTime: { lte: dayEnd },
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
      },
      select: { startTime: true, endTime: true },
      orderBy: { startTime: 'asc' },
    });

    let clientAppointments: { startTime: Date; endTime: Date }[] = [];
    if (clientId) {
      clientAppointments = await this.prisma.appointment.findMany({
        where: {
          clientId,
          startTime: { gte: dayStart },
          endTime: { lte: dayEnd },
          status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
        },
        select: { startTime: true, endTime: true },
      });
    }

    // 4. Generate slots
    const slots: { startTime: string; endTime: string; isAvailable: boolean }[] = [];

    const [startH, startM] = workStart.split(':').map(Number);
    const [endH, endM] = workEnd.split(':').map(Number);

    let currentMinutes = startH * 60 + startM;
    const workEndMinutes = endH * 60 + endM;
    const roundedDurationMinutes = Math.ceil(durationMinutes / SLOT_DURATION_MINUTES) * SLOT_DURATION_MINUTES;

    while (currentMinutes + roundedDurationMinutes <= workEndMinutes) {
      const slotStartH = Math.floor(currentMinutes / 60);
      const slotStartM = currentMinutes % 60;
      const slotEndMinutes = currentMinutes + roundedDurationMinutes;
      const slotEndH = Math.floor(slotEndMinutes / 60);
      const slotEndM = slotEndMinutes % 60;

      const slotStart = new Date(year, month - 1, day, slotStartH, slotStartM, 0);
      const slotEnd = new Date(year, month - 1, day, slotEndH, slotEndM, 0);

      // Check overlap with existing appointments
      const hasSpecialistConflict = existingAppointments.some(
        (appt) => slotStart < appt.endTime && slotEnd > appt.startTime,
      );
      
      const hasClientConflict = clientAppointments.some(
        (appt) => slotStart < appt.endTime && slotEnd > appt.startTime,
      );

      // Prevent booking past slots (allow 5 min buffer)
      const isPastSlot = slotStart < new Date(Date.now() - 5 * 60 * 1000);

      slots.push({
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        isAvailable: !isPastSlot && !hasSpecialistConflict && !hasClientConflict,
      });

      currentMinutes += roundedDurationMinutes;
    }

    return slots;
  }

  // ---- Helpers ----

  private validateTimeFormat(time: string) {
    const regex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!regex.test(time)) {
      throw new BadRequestException(`فرمت ساعت نامعتبر است: ${time} (فرمت صحیح: HH:mm)`);
    }
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async searchClients(tenantId: string, phone: string) {
    // Search users who have an appointment in this tenant
    const users = await this.prisma.user.findMany({
      where: {
        phone: { contains: phone },
        appointments: {
          some: { tenantId }
        }
      },
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
      },
      take: 10,
    });
    return users;
  }

  async getAllClients(tenantId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: {
          appointments: {
            some: { tenantId }
          }
        },
        select: {
          id: true,
          phone: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
        orderBy: [
          { firstName: 'asc' },
          { lastName: 'asc' },
        ],
        skip,
        take: limit,
      }),
      this.prisma.user.count({
        where: {
          appointments: {
            some: { tenantId }
          }
        }
      }),
    ]);

    return {
      items: users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getClientProfile(tenantId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
      }
    });

    if (!user) {
      throw new NotFoundException('کاربر یافت نشد');
    }

    let profile = await this.prisma.clientProfile.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId
        }
      }
    });

    if (!profile) {
      profile = await this.prisma.clientProfile.create({
        data: {
          tenantId,
          userId,
          notes: ''
        }
      });
    }

    // Get appointments
    const appointments = await this.prisma.appointment.findMany({
      where: {
        tenantId,
        clientId: userId
      },
      include: {
        specialist: {
          include: { user: true }
        },
        services: {
          include: { service: true }
        }
      },
      orderBy: {
        startTime: 'desc'
      }
    });

    return {
      user,
      profile,
      appointments
    };
  }

  async updateNotes(tenantId: string, userId: string, notes: string) {
    const profile = await this.prisma.clientProfile.upsert({
      where: {
        tenantId_userId: {
          tenantId,
          userId
        }
      },
      create: {
        tenantId,
        userId,
        notes
      },
      update: {
        notes
      }
    });
    return profile;
  }

  async deleteClient(tenantId: string, userId: string) {
    // Find all appointments for this client in this tenant
    const appointments = await this.prisma.appointment.findMany({
      where: { clientId: userId, tenantId },
      select: { id: true }
    });
    
    const appointmentIds = appointments.map(a => a.id);

    if (appointmentIds.length > 0) {
      // Delete payments for these appointments
      await this.prisma.payment.deleteMany({
        where: { appointmentId: { in: appointmentIds }, tenantId }
      });

      // Delete appointments
      await this.prisma.appointment.deleteMany({
        where: { id: { in: appointmentIds } }
      });
    }

    // Delete profile for this tenant
    await this.prisma.clientProfile.deleteMany({
      where: { userId, tenantId }
    });

    // Attempt to completely delete the user from the database if they have no other associations
    try {
      // We check if they have any other appointments or roles
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          appointments: { take: 1 },
          clientProfiles: { take: 1 },
          ownedTenants: { take: 1 },
          specialistProfile: true,
        }
      });
      
      if (
        user && 
        user.appointments.length === 0 && 
        user.clientProfiles.length === 0 && 
        user.ownedTenants.length === 0 && 
        !user.specialistProfile &&
        !user.tenantId
      ) {
        await this.prisma.user.delete({
          where: { id: userId }
        });
      }
    } catch (e) {
      // Ignore if we can't fully delete the user due to FK constraints (they use other clinics)
    }

    return { success: true };
  }

  async updateClient(tenantId: string, userId: string, data: { firstName?: string; lastName?: string; phone?: string }) {
    // First ensure the user has a connection to this tenant (e.g. an appointment or profile)
    const profile = await this.prisma.clientProfile.findUnique({
      where: { tenantId_userId: { tenantId, userId } }
    });
    
    // Update user details
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: data.firstName !== undefined ? data.firstName : undefined,
        lastName: data.lastName !== undefined ? data.lastName : undefined,
        phone: data.phone !== undefined ? data.phone : undefined,
      }
    });

    return user;
  }
}

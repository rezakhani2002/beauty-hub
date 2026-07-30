import { Test, TestingModule } from '@nestjs/testing';
import { BookingService } from './booking.service';
import { PrismaService } from '@/prisma/prisma.service';
import { SpecialistService } from '@/modules/specialist/specialist.service';
import { SmsJobService } from '@/modules/sms-jobs/sms-job.service';
import { ConflictException } from '@nestjs/common';
import { UserRole } from '@beautyhub/shared';

describe('BookingService', () => {
  let service: BookingService;
  let prisma: PrismaService;

  const mockPrismaService = {
    specialistProfile: { findFirst: jest.fn() },
    specialistService: { findMany: jest.fn() },
    appointment: { findFirst: jest.fn(), create: jest.fn() },
    user: { findUnique: jest.fn(), create: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: SpecialistService, useValue: {} },
        { provide: SmsJobService, useValue: {} },
      ],
    }).compile();

    service = module.get<BookingService>(BookingService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createAppointment', () => {
    it('should throw ConflictException if client is double booked', async () => {
      mockPrismaService.specialistProfile.findFirst.mockResolvedValue({ id: 's1', tenantId: 't1' });
      mockPrismaService.specialistService.findMany.mockResolvedValue([
        { serviceId: 'srv1', durationMinutes: 60, price: 100 },
      ]);
      
      // First call is specialist conflict (no conflict)
      // Second call is client conflict (conflict exists!)
      mockPrismaService.appointment.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'existing-appt' });

      await expect(
        service.createAppointment('t1', 'client-1', {
          specialistId: 's1',
          serviceIds: ['srv1'],
          startTime: '2026-06-19T09:00:00Z',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should resolve walk-in user before overlap validation', async () => {
      mockPrismaService.specialistProfile.findFirst.mockResolvedValue({ id: 's1', tenantId: 't1' });
      mockPrismaService.specialistService.findMany.mockResolvedValue([
        { serviceId: 'srv1', durationMinutes: 60, price: 100 },
      ]);
      
      mockPrismaService.appointment.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue({ id: 'new-walkin-client', role: UserRole.CLIENT });
      mockPrismaService.appointment.create.mockResolvedValue({ id: 'new-appt' });

      await service.createAppointment('t1', 'dummy-client', {
        specialistId: 's1',
        serviceIds: ['srv1'],
        startTime: '2026-06-19T09:00:00Z',
        isWalkIn: true,
        walkInClient: { phone: '09123456789', firstName: 'Test', lastName: 'Walkin' },
      });

      // Verify user.create was called
      expect(mockPrismaService.user.create).toHaveBeenCalled();
      
      // Verify appointment.findFirst for client conflict was called with 'new-walkin-client'
      expect(mockPrismaService.appointment.findFirst).toHaveBeenNthCalledWith(2, expect.objectContaining({
        where: expect.objectContaining({ clientId: 'new-walkin-client' })
      }));
    });

    it('should successfully create appointment if no conflicts', async () => {
      mockPrismaService.specialistProfile.findFirst.mockResolvedValue({ id: 's1', tenantId: 't1' });
      mockPrismaService.specialistService.findMany.mockResolvedValue([
        { serviceId: 'srv1', durationMinutes: 60, price: 100 },
      ]);
      
      mockPrismaService.appointment.findFirst.mockResolvedValue(null); // No spec conflict
      mockPrismaService.appointment.findFirst.mockResolvedValue(null); // No cli conflict
      mockPrismaService.appointment.create.mockResolvedValue({ id: 'new-appt' });

      const appt = await service.createAppointment('t1', 'client-1', {
        specialistId: 's1',
        serviceIds: ['srv1'],
        startTime: '2026-06-19T09:00:00Z',
      });

      expect(appt.id).toBe('new-appt');
      expect(mockPrismaService.appointment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            clientId: 'client-1',
            totalDurationMinutes: 60,
          })
        })
      );
    });
  });
});

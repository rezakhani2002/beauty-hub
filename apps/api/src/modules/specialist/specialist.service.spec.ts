import { Test, TestingModule } from '@nestjs/testing';
import { SpecialistService } from './specialist.service';
import { PrismaService } from '@/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('SpecialistService', () => {
  let service: SpecialistService;
  let prisma: PrismaService;

  const mockPrismaService = {
    specialistProfile: {
      findFirst: jest.fn(),
    },
    scheduleOverride: {
      findUnique: jest.fn(),
    },
    weeklySchedule: {
      findUnique: jest.fn(),
    },
    appointment: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpecialistService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SpecialistService>(SpecialistService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAvailableSlots', () => {
    it('should generate contiguous 30-min slots based on duration', async () => {
      mockPrismaService.specialistProfile.findFirst.mockResolvedValue({ id: 's1', tenantId: 't1' });
      mockPrismaService.scheduleOverride.findUnique.mockResolvedValue(null);
      mockPrismaService.weeklySchedule.findUnique.mockResolvedValue({
        startTime: '09:00',
        endTime: '12:00',
        isActive: true,
      });
      // No existing appointments
      mockPrismaService.appointment.findMany.mockResolvedValue([]);

      const slots = await service.getAvailableSlots('t1', 's1', '2026-06-19', 60);
      
      // Expected slots for 60-min duration within 09:00-12:00 stepping by 15 mins:
      // Total workable minutes: 180. Duration: 60. Max start time: 120 mins after 09:00.
      // 120 / 15 = 8 + 1 = 9 slots.
      expect(slots).toHaveLength(9);
      expect(slots[0].isAvailable).toBe(true);
    });

    it('should filter out slots overlapping with client appointments if clientId is passed', async () => {
      mockPrismaService.specialistProfile.findFirst.mockResolvedValue({ id: 's1', tenantId: 't1' });
      mockPrismaService.scheduleOverride.findUnique.mockResolvedValue(null);
      mockPrismaService.weeklySchedule.findUnique.mockResolvedValue({
        startTime: '09:00',
        endTime: '12:00',
        isActive: true,
      });
      
      const [year, month, day] = [2026, 6, 19];
      
      // Mock existing appointments
      mockPrismaService.appointment.findMany.mockImplementation((args) => {
        if (args.where && args.where.clientId) {
          // Client has an appointment 09:30 - 10:30
          return Promise.resolve([
            {
              startTime: new Date(year, month - 1, day, 9, 30, 0),
              endTime: new Date(year, month - 1, day, 10, 30, 0),
            }
          ]);
        }
        return Promise.resolve([]); // Specialist is free
      });

      const slots = await service.getAvailableSlots('t1', 's1', '2026-06-19', 60, 'client-1');
      
      expect(slots.length).toBe(9);
      const freeSlots = slots.filter(s => s.isAvailable);
      // Slots starting at:
      // 09:00 (ends 10:00, overlaps 09:30-10:30) -> false
      // 09:15 (ends 10:15, overlaps) -> false
      // 09:30 (ends 10:30, overlaps) -> false
      // 09:45 (ends 10:45, overlaps) -> false
      // 10:00 (ends 11:00, overlaps) -> false
      // 10:15 (ends 11:15, overlaps) -> false
      // 10:30 (ends 11:30, free) -> true
      // 10:45 (ends 11:45, free) -> true
      // 11:00 (ends 12:00, free) -> true
      
      expect(freeSlots).toHaveLength(3);
    });

    it('should process local time bounds accurately', async () => {
      mockPrismaService.specialistProfile.findFirst.mockResolvedValue({ id: 's1', tenantId: 't1' });
      mockPrismaService.scheduleOverride.findUnique.mockResolvedValue(null);
      mockPrismaService.weeklySchedule.findUnique.mockResolvedValue({
        startTime: '09:00',
        endTime: '10:00',
        isActive: true,
      });
      mockPrismaService.appointment.findMany.mockResolvedValue([]);

      const slots = await service.getAvailableSlots('t1', 's1', '2026-06-19', 60);
      
      expect(slots).toHaveLength(1);
      const localDate = new Date(2026, 5, 19, 9, 0, 0); // June 19, 09:00 local
      expect(slots[0].startTime).toBe(localDate.toISOString());
    });
  });
});

import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class LocationService {
  constructor(private readonly prisma: PrismaService) {}

  /** Get all provinces */
  async getProvinces() {
    return this.prisma.province.findMany({
      orderBy: { name: 'asc' },
    });
  }

  /** Get cities for a province */
  async getCities(provinceId: number) {
    return this.prisma.city.findMany({
      where: { provinceId },
      orderBy: { name: 'asc' },
    });
  }

  /** Get districts for a city */
  async getDistricts(cityId: number) {
    return this.prisma.district.findMany({
      where: { cityId },
      orderBy: { name: 'asc' },
    });
  }

  /** Get neighborhoods for a district */
  async getNeighborhoods(districtId: number) {
    return this.prisma.neighborhood.findMany({
      where: { districtId },
      orderBy: { name: 'asc' },
    });
  }

  /** Search locations by name (across all levels) */
  async search(query: string) {
    const searchTerm = `%${query}%`;

    const [provinces, cities, districts, neighborhoods] = await Promise.all([
      this.prisma.province.findMany({
        where: { name: { contains: query } },
        take: 5,
      }),
      this.prisma.city.findMany({
        where: { name: { contains: query } },
        include: { province: { select: { name: true } } },
        take: 10,
      }),
      this.prisma.district.findMany({
        where: { name: { contains: query } },
        include: {
          city: {
            select: {
              name: true,
              province: { select: { name: true } },
            },
          },
        },
        take: 10,
      }),
      this.prisma.neighborhood.findMany({
        where: { name: { contains: query } },
        include: {
          district: {
            select: {
              name: true,
              city: {
                select: {
                  name: true,
                  province: { select: { name: true } },
                },
              },
            },
          },
        },
        take: 10,
      }),
    ]);

    return { provinces, cities, districts, neighborhoods };
  }
}

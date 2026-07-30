import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

const SLOT_DURATION_MINUTES = 30;

interface CreateServiceInput {
  globalServiceId: string;
  postCareInstructions?: string;
}

interface UpdateServiceInput {
  isActive?: boolean;
  postCareInstructions?: string;
}

@Injectable()
export class ServiceCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async getGlobalServices() {
    return this.prisma.globalServiceCategory.findMany({
      include: {
        globalServices: {
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createService(tenantId: string, input: CreateServiceInput) {
    const globalService = await this.prisma.globalService.findUnique({
      where: { id: input.globalServiceId },
    });
    if (!globalService) {
      throw new NotFoundException('خدمت سراسری یافت نشد');
    }

    // Check if the salon already has this service
    const existing = await this.prisma.service.findFirst({
      where: { tenantId, globalServiceId: input.globalServiceId },
    });
    if (existing) {
       // if it was soft-deleted, reactivate it, otherwise throw error
       if (!existing.isActive) {
         return this.prisma.service.update({
           where: { id: existing.id },
           data: {
             isActive: true,
             postCareInstructions: input.postCareInstructions,
           }
         });
       }
       throw new BadRequestException('این خدمت قبلاً در سیستم ثبت شده است');
    }

    return this.prisma.service.create({
      data: {
        tenantId,
        globalServiceId: input.globalServiceId,
        postCareInstructions: input.postCareInstructions,
      },
    });
  }

  async listServices(tenantId: string) {
    return this.prisma.service.findMany({
      where: {
        tenantId,
        isActive: true,
      },
      include: {
        globalService: {
          include: { category: true }
        },
      },
      orderBy: { globalService: { name: 'asc' } },
    });
  }

  async getService(tenantId: string, serviceId: string) {
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
      include: {
        globalService: { include: { category: true } }
      },
    });
    if (!service) {
      throw new NotFoundException('خدمت یافت نشد');
    }
    return service;
  }

  async updateService(tenantId: string, serviceId: string, input: UpdateServiceInput) {
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
    });
    if (!service) {
      throw new NotFoundException('خدمت یافت نشد');
    }

    return this.prisma.service.update({
      where: { id: serviceId },
      data: input,
    });
  }

  async deleteService(tenantId: string, serviceId: string) {
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
    });
    if (!service) {
      throw new NotFoundException('خدمت یافت نشد');
    }

    return this.prisma.service.update({
      where: { id: serviceId },
      data: { isActive: false },
    });
  }

  async listPublicServices(tenantId: string) {
    // Return all categories that have active services for this tenant
    const services = await this.prisma.service.findMany({
      where: { tenantId, isActive: true },
      include: {
        globalService: {
          include: { category: true }
        },
        specialistServices: {
          select: { price: true, durationMinutes: true }
        }
      },
    });

    // Group by category
    const categoriesMap = new Map<string, any>();
    
    for (const service of services) {
      const cat = service.globalService.category;
      if (!categoriesMap.has(cat.id)) {
        categoriesMap.set(cat.id, {
          id: cat.id,
          name: cat.name,
          type: cat.type,
          sortOrder: cat.sortOrder,
          services: [],
        });
      }
      let minPrice = null;
      let maxPrice = null;
      let durationMinutes = null;

      if (service.specialistServices && service.specialistServices.length > 0) {
        const prices = service.specialistServices.map((s: any) => Number(s.price));
        const durations = service.specialistServices.map((s: any) => s.durationMinutes);
        minPrice = Math.min(...prices);
        maxPrice = Math.max(...prices);
        durationMinutes = Math.min(...durations);
      }

      categoriesMap.get(cat.id).services.push({
        id: service.id,
        name: service.globalService.name,
        description: service.globalService.description,
        minPrice,
        maxPrice,
        durationMinutes,
      });
    }

    const categories = Array.from(categoriesMap.values()).sort((a, b) => a.sortOrder - b.sortOrder);
    
    // Sort services inside categories
    categories.forEach(c => c.services.sort((a: any, b: any) => a.name.localeCompare(b.name)));

    return categories;
  }
}

import { Injectable, BadRequestException, ForbiddenException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { UserRole, TenantType, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, normalizeIranPhone, Gender } from '@beautyhub/shared';

interface CreateTenantInput {
  name: string;
  type: TenantType;
  phone: string;
  address: string;
  provinceId: number;
  cityId: number;
  districtId: number;
  neighborhoodId: number;
  description?: string;
}

interface TenantSearchInput {
  provinceId?: number;
  cityId?: number;
  districtId?: number;
  neighborhoodId?: number;
  type?: TenantType;
  query?: string;
  page?: number;
  limit?: number;
}

export interface PublicRegisterTenantInput {
  name: string;
  type: TenantType;
  ownerPhone: string;
  ownerFirstName: string;
  ownerLastName: string;
  ownerGender?: Gender;
  address: string;
  provinceId: number;
  cityId: number;
  districtId: number;
  neighborhoodId: number;
}

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  /** Generate a URL-safe slug from a Persian name */
  private generateSlug(name: string): string {
    // Convert Persian name to a URL-safe slug
    // Remove special characters, replace spaces with hyphens
    const slug = name
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\u0600-\u06FF\w-]/g, '') // Keep Persian chars, alphanumeric, and hyphens
      .toLowerCase();
    
    // Append a random suffix to guarantee uniqueness
    const suffix = Math.random().toString(36).slice(2, 8);
    return `${slug}-${suffix}`;
  }

  /** Register a new business (salon or clinic) */
  async register(ownerId: string, input: CreateTenantInput) {
    // Verify the user doesn't already own a tenant
    const existingTenant = await this.prisma.tenant.findFirst({
      where: { ownerId },
    });
    if (existingTenant) {
      throw new BadRequestException('شما قبلاً یک کسب‌وکار ثبت کرده‌اید');
    }

    // Verify location hierarchy exists
    const neighborhood = await this.prisma.neighborhood.findFirst({
      where: {
        id: input.neighborhoodId,
        districtId: input.districtId,
        district: {
          cityId: input.cityId,
          city: {
            provinceId: input.provinceId,
          },
        },
      },
    });

    if (!neighborhood) {
      throw new BadRequestException('اطلاعات مکانی نامعتبر است');
    }

    const slug = this.generateSlug(input.name);

    // Create tenant with isVerified=false (needs Super Admin approval)
    const tenant = await this.prisma.tenant.create({
      data: {
        name: input.name,
        slug,
        type: input.type,
        phone: input.phone,
        address: input.address,
        provinceId: input.provinceId,
        cityId: input.cityId,
        districtId: input.districtId,
        neighborhoodId: input.neighborhoodId,
        description: input.description,
        ownerId,
        isVerified: false,
        isActive: true,
      },
      include: {
        province: { select: { name: true } },
        city: { select: { name: true } },
        district: { select: { name: true } },
        neighborhood: { select: { name: true } },
      },
    });

    // Update the owner's tenantId and role to OWNER
    await this.prisma.user.update({
      where: { id: ownerId },
      data: { tenantId: tenant.id, role: UserRole.OWNER },
    });

    return tenant;
  }

  /** Public Register: Guests requesting to register their business */
  async publicRegister(input: PublicRegisterTenantInput) {
    // 1. Verify location hierarchy exists
    const neighborhood = await this.prisma.neighborhood.findFirst({
      where: {
        id: input.neighborhoodId,
        districtId: input.districtId,
        district: {
          cityId: input.cityId,
          city: {
            provinceId: input.provinceId,
          },
        },
      },
    });

    if (!neighborhood) {
      throw new BadRequestException('اطلاعات مکانی نامعتبر است');
    }

    // 2. Find or Create the Owner User
    const normalizedPhone = normalizeIranPhone(input.ownerPhone);
    let owner = await this.prisma.user.findUnique({
      where: { phone: normalizedPhone },
    });

    if (!owner) {
      owner = await this.prisma.user.create({
        data: {
          phone: normalizedPhone,
          firstName: input.ownerFirstName,
          lastName: input.ownerLastName,
          gender: input.ownerGender,
          role: UserRole.OWNER,
          isActive: true,
        },
      });
    } else {
      // Check if they already own a tenant
      const existingTenant = await this.prisma.tenant.findFirst({
        where: { ownerId: owner.id },
      });
      if (existingTenant) {
        throw new BadRequestException('شما قبلاً یک کسب‌وکار ثبت کرده‌اید');
      }
    }

    // 3. Create the Tenant (isVerified: false)
    const slug = this.generateSlug(input.name);

    const tenant = await this.prisma.tenant.create({
      data: {
        name: input.name,
        slug,
        type: input.type,
        phone: input.ownerPhone, // Use owner's phone as default tenant phone
        address: input.address,
        provinceId: input.provinceId,
        cityId: input.cityId,
        districtId: input.districtId,
        neighborhoodId: input.neighborhoodId,
        ownerId: owner.id,
        isVerified: false,
        isActive: true,
      },
      include: {
        province: { select: { name: true } },
        city: { select: { name: true } },
        district: { select: { name: true } },
        neighborhood: { select: { name: true } },
      },
    });

    // Optionally assign the user to this tenant if they didn't have one and ensure they are OWNER
    if (!owner.tenantId || owner.role !== UserRole.OWNER) {
      await this.prisma.user.update({
        where: { id: owner.id },
        data: { tenantId: tenant.id, role: UserRole.OWNER },
      });
    }

    return tenant;
  }

  /** Get a tenant by ID */
  async findById(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        province: { select: { name: true } },
        city: { select: { name: true } },
        district: { select: { name: true } },
        neighborhood: { select: { name: true } },
        owner: { select: { id: true, phone: true, firstName: true, lastName: true } },
      },
    });

    if (!tenant) {
      throw new NotFoundException('کسب‌وکار یافت نشد');
    }

    return tenant;
  }

  /** Get a tenant by slug (public profile) */
  async findBySlug(slug: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug },
      include: {
        province: { select: { name: true } },
        city: { select: { name: true } },
        district: { select: { name: true } },
        neighborhood: { select: { name: true } },
      },
    });

    if (!tenant) {
      throw new NotFoundException('کسب‌وکار یافت نشد');
    }

    return tenant;
  }

  /** Super Admin: List all pending (unverified) tenants */
  async listPending(page: number = 1, limit: number = DEFAULT_PAGE_SIZE) {
    limit = Math.min(limit, MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where: { isVerified: false, isActive: true },
        include: {
          province: { select: { name: true } },
          city: { select: { name: true } },
          district: { select: { name: true } },
          neighborhood: { select: { name: true } },
          owner: { select: { phone: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.tenant.count({ where: { isVerified: false, isActive: true } }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Super Admin: Approve a business */
  async approve(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('کسب‌وکار یافت نشد');
    }
    if (tenant.isVerified) {
      throw new BadRequestException('این کسب‌وکار قبلاً تایید شده است');
    }

    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: { isVerified: true },
    });
  }

  /** Super Admin: Reject (deactivate) a business */
  async reject(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('کسب‌وکار یافت نشد');
    }

    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: { isActive: false, isVerified: false },
    });
  }

  /** Public: Search/discover active & verified businesses */
  async search(params: TenantSearchInput) {
    const page = params.page || 1;
    const limit = Math.min(params.limit || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const where: any = {
      isActive: true,
      isVerified: true,
    };

    if (params.provinceId) where.provinceId = params.provinceId;
    if (params.cityId) where.cityId = params.cityId;
    if (params.districtId) where.districtId = params.districtId;
    if (params.neighborhoodId) where.neighborhoodId = params.neighborhoodId;
    if (params.type) where.type = params.type;
    if (params.query) {
      where.OR = [
        { name: { contains: params.query, mode: 'insensitive' } },
        { description: { contains: params.query, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where,
        include: {
          province: { select: { name: true } },
          city: { select: { name: true } },
          district: { select: { name: true } },
          neighborhood: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.tenant.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Authenticated owner/receptionist: Get their own tenant */
  async getMyTenant(userId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { ownerId: userId },
      include: {
        province: { select: { name: true } },
        city: { select: { name: true } },
        district: { select: { name: true } },
        neighborhood: { select: { name: true } },
      },
    });

    if (!tenant) {
      // Fallback: if user is a staff member, get their tenantId from their user record
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user?.tenantId) {
        return this.findById(user.tenantId);
      }
      throw new NotFoundException('شما به هیچ کسب‌وکاری متصل نیستید');
    }

    return tenant;
  }

  /** Authenticated owner: Update their own tenant's editable fields */
  async updateMyTenant(
    userId: string,
    data: { name?: string; description?: string; address?: string; phone?: string },
  ) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { ownerId: userId },
    });

    if (!tenant) {
      // Fallback for staff: look up user's tenantId
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user?.tenantId) {
        throw new NotFoundException('کسب‌وکار یافت نشد');
      }
      // Staff can't update tenant info – only owner can
      throw new ForbiddenException('فقط مدیر کسب‌وکار می‌تواند تنظیمات را ویرایش کند');
    }

    return this.prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.phone !== undefined && { phone: data.phone }),
      },
    });
  }

  // ============================================
  // Staff Management (Owner only)
  // ============================================

  async listStaff(ownerId: string) {
    const tenant = await this.prisma.tenant.findFirst({ where: { ownerId } });
    if (!tenant) throw new NotFoundException('کسب‌وکار یافت نشد');

    return this.prisma.user.findMany({
      where: { tenantId: tenant.id },
      include: {
        specialistProfile: {
          include: {
            specialistServices: {
              include: { service: { include: { globalService: { select: { name: true } } } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addStaff(ownerId: string, input: any) {
    const tenant = await this.prisma.tenant.findFirst({ where: { ownerId } });
    if (!tenant) throw new NotFoundException('کسب‌وکار یافت نشد');

    const normalizedPhone = normalizeIranPhone(input.phone);
    let user = await this.prisma.user.findUnique({ where: { phone: normalizedPhone } });

    if (user) {
      if (user.tenantId && user.tenantId !== tenant.id) {
        throw new ConflictException('این شماره موبایل در کسب‌وکار دیگری ثبت شده است');
      }
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          role: input.role,
          tenantId: tenant.id,
        },
      });
    } else {
      user = await this.prisma.user.create({
        data: {
          phone: normalizedPhone,
          firstName: input.firstName,
          lastName: input.lastName,
          role: input.role,
          tenantId: tenant.id,
        },
      });
    }

    if (input.role === UserRole.SPECIALIST) {
      const existingProfile = await this.prisma.specialistProfile.findUnique({
        where: { userId: user.id },
      });
      if (!existingProfile) {
        await this.prisma.specialistProfile.create({
          data: {
            userId: user.id,
            tenantId: tenant.id,
            bio: input.bio,
            specialistServices: {
              create: (input.services || []).map((s: any) => ({
                serviceId: s.serviceId,
                durationMinutes: s.durationMinutes,
                price: s.price,
              })),
            },
          },
        });
      } else {
        // If profile exists, just update bio. (Updating services requires more complex logic, usually done via updateStaff)
        await this.prisma.specialistProfile.update({
          where: { id: existingProfile.id },
          data: { bio: input.bio },
        });
      }
    } else if (input.role === UserRole.RECEPTIONIST) {
      // If changed from SPECIALIST to RECEPTIONIST, we could delete the profile, but for safety we'll leave it or deactivate it.
      // For now, doing nothing is fine.
    }

    return user;
  }

  async updateStaff(ownerId: string, staffId: string, input: any) {
    const tenant = await this.prisma.tenant.findFirst({ where: { ownerId } });
    if (!tenant) throw new NotFoundException('کسب‌وکار یافت نشد');

    const user = await this.prisma.user.findFirst({
      where: { id: staffId, tenantId: tenant.id },
      include: { specialistProfile: true },
    });

    if (!user) throw new NotFoundException('پرسنل یافت نشد');

    await this.prisma.user.update({
      where: { id: staffId },
      data: {
        ...(input.firstName && { firstName: input.firstName }),
        ...(input.lastName && { lastName: input.lastName }),
        ...(input.role && { role: input.role }),
      },
    });

    const targetRole = input.role || user.role;

    if (targetRole === UserRole.SPECIALIST) {
      let profile = user.specialistProfile;
      if (!profile) {
        profile = await this.prisma.specialistProfile.create({
          data: { userId: user.id, tenantId: tenant.id },
        });
      }

      if (input.bio !== undefined) {
        await this.prisma.specialistProfile.update({
          where: { id: profile.id },
          data: { bio: input.bio },
        });
      }

      if (input.services) {
        await this.prisma.specialistService.deleteMany({
          where: { specialistId: profile.id },
        });
        await this.prisma.specialistService.createMany({
          data: input.services.map((s: any) => ({
            specialistId: profile.id,
            serviceId: s.serviceId,
            durationMinutes: s.durationMinutes,
            price: s.price,
          })),
        });
      }
    }

    return this.prisma.user.findUnique({
      where: { id: staffId },
      include: {
        specialistProfile: {
          include: {
            specialistServices: {
              include: { service: { include: { globalService: { select: { name: true } } } } },
            },
          },
        },
      },
    });
  }

  async removeStaff(ownerId: string, staffId: string) {
    const tenant = await this.prisma.tenant.findFirst({ where: { ownerId } });
    if (!tenant) throw new NotFoundException('کسب‌وکار یافت نشد');

    const user = await this.prisma.user.findFirst({
      where: { id: staffId, tenantId: tenant.id },
    });

    if (!user) throw new NotFoundException('پرسنل یافت نشد');
    if (user.id === ownerId) throw new BadRequestException('نمی‌توانید خودتان را حذف کنید');

    // Remove from tenant and revert role to CLIENT
    await this.prisma.user.update({
      where: { id: staffId },
      data: { tenantId: null, role: UserRole.CLIENT },
    });
  }
}

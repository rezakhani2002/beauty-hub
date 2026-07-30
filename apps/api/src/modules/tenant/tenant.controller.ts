import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { TenantService } from './tenant.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole, TenantType } from '@beautyhub/shared';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsInt,
  IsOptional,
  MinLength,
  Matches,
  IsNumber,
  Min,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Gender } from '@beautyhub/shared';

// ---- DTOs ----

class RegisterTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'نام کسب‌وکار الزامی است' })
  @MinLength(2)
  name!: string;

  @IsEnum(TenantType, { message: 'نوع کسب‌وکار نامعتبر است' })
  type!: TenantType;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @IsNotEmpty({ message: 'آدرس الزامی است' })
  address!: string;

  @IsInt()
  provinceId!: number;

  @IsInt()
  cityId!: number;

  @IsInt()
  districtId!: number;

  @IsInt()
  neighborhoodId!: number;

  @IsOptional()
  @IsString()
  description?: string;
}

class PublicRegisterTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'نام کسب‌وکار الزامی است' })
  @MinLength(2)
  name!: string;

  @IsEnum(TenantType, { message: 'نوع کسب‌وکار نامعتبر است' })
  type!: TenantType;

  @IsString()
  @IsNotEmpty({ message: 'شماره موبایل مالک الزامی است' })
  ownerPhone!: string;

  @IsString()
  @IsNotEmpty({ message: 'نام مالک الزامی است' })
  ownerFirstName!: string;

  @IsString()
  @IsNotEmpty({ message: 'نام خانوادگی مالک الزامی است' })
  ownerLastName!: string;

  @IsEnum(Gender, { message: 'جنسیت نامعتبر است' })
  @IsOptional()
  ownerGender?: Gender;

  @IsString()
  @IsNotEmpty({ message: 'آدرس الزامی است' })
  address!: string;

  @IsInt()
  provinceId!: number;

  @IsInt()
  cityId!: number;

  @IsInt()
  districtId!: number;

  @IsInt()
  neighborhoodId!: number;
}

class UpdateMyTenantDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

class SpecialistServiceItemDto {
  @IsString() @IsNotEmpty()
  serviceId!: string;

  @IsInt() @Min(15)
  durationMinutes!: number;

  @IsNumber() @Min(0)
  price!: number;
}

class AddStaffDto {
  @IsString() @Matches(/^(\+98|0)?9\d{9}$/)
  phone!: string;

  @IsString() @IsNotEmpty() @MinLength(2)
  firstName!: string;

  @IsString() @IsNotEmpty() @MinLength(2)
  lastName!: string;

  @IsEnum(UserRole)
  role!: UserRole;

  @IsOptional() @IsString()
  bio?: string;

  @IsOptional() @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecialistServiceItemDto)
  services?: SpecialistServiceItemDto[];
}

class UpdateStaffDto {
  @IsOptional() @IsString() @MinLength(2)
  firstName?: string;

  @IsOptional() @IsString() @MinLength(2)
  lastName?: string;

  @IsOptional() @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional() @IsString()
  bio?: string;

  @IsOptional() @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecialistServiceItemDto)
  services?: SpecialistServiceItemDto[];
}

@Controller('tenants')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  // ============================================
  // Authenticated: Register a new business
  // ============================================

  @Post('register')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async register(
    @CurrentUser() user: { userId: string },
    @Body() body: RegisterTenantDto,
  ) {
    const tenant = await this.tenantService.register(user.userId, body);
    return {
      success: true,
      message: 'کسب‌وکار شما با موفقیت ثبت شد و در انتظار تایید مدیریت است',
      data: tenant,
    };
  }

  // ============================================
  // Public: Guest Registration Request
  // ============================================
  
  @Post('public-register')
  @HttpCode(HttpStatus.CREATED)
  async publicRegister(@Body() body: PublicRegisterTenantDto) {
    const tenant = await this.tenantService.publicRegister(body);
    return {
      success: true,
      message: 'درخواست ثبت کسب‌وکار شما دریافت شد و پس از بررسی فعال خواهد شد.',
      data: tenant,
    };
  }

  // ============================================
  // Super Admin: Pending approvals
  // ============================================

  @Get('admin/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async listPending(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.tenantService.listPending(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : undefined,
    );
    return { success: true, data };
  }

  @Patch('admin/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.OK)
  async approve(@Param('id') id: string) {
    const tenant = await this.tenantService.approve(id);
    return {
      success: true,
      message: 'کسب‌وکار تایید شد',
      data: tenant,
    };
  }

  @Patch('admin/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.OK)
  async reject(@Param('id') id: string) {
    const tenant = await this.tenantService.reject(id);
    return {
      success: true,
      message: 'کسب‌وکار رد شد',
      data: tenant,
    };
  }

  // ============================================
  // Authenticated: Get & Update my own tenant
  // ============================================

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMyTenant(@CurrentUser() user: { userId: string }) {
    const data = await this.tenantService.getMyTenant(user.userId);
    return { success: true, data };
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  async updateMyTenant(
    @CurrentUser() user: { userId: string },
    @Body() body: UpdateMyTenantDto,
  ) {
    const data = await this.tenantService.updateMyTenant(user.userId, body);
    return { success: true, message: '\u062a\u0646\u0638\u06cc\u0645\u0627\u062a \u0628\u0627 \u0645\u0648\u0641\u0642\u06cc\u062a \u0630\u062e\u06cc\u0631\u0647 \u0634\u062f', data };
  }

  // ============================================
  // Authenticated Owner: Staff Management
  // ============================================

  @Get('staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  async listStaff(@CurrentUser() user: { userId: string }) {
    const data = await this.tenantService.listStaff(user.userId);
    return { success: true, data };
  }

  @Post('staff')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  @HttpCode(HttpStatus.CREATED)
  async addStaff(
    @CurrentUser() user: { userId: string },
    @Body() body: AddStaffDto,
  ) {
    const data = await this.tenantService.addStaff(user.userId, body);
    return { success: true, message: 'پرسنل با موفقیت اضافه شد', data };
  }

  @Patch('staff/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  async updateStaff(
    @CurrentUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: UpdateStaffDto,
  ) {
    const data = await this.tenantService.updateStaff(user.userId, id, body);
    return { success: true, message: 'اطلاعات پرسنل بروزرسانی شد', data };
  }

  @Delete('staff/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  async removeStaff(
    @CurrentUser() user: { userId: string },
    @Param('id') id: string,
  ) {
    await this.tenantService.removeStaff(user.userId, id);
    return { success: true, message: 'پرسنل حذف شد' };
  }

  // ============================================
  // Public: Discovery & Profile
  // ============================================

  @Get('search')
  async search(
    @Query('provinceId') provinceId?: string,
    @Query('cityId') cityId?: string,
    @Query('districtId') districtId?: string,
    @Query('neighborhoodId') neighborhoodId?: string,
    @Query('type') type?: TenantType,
    @Query('q') query?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.tenantService.search({
      provinceId: provinceId ? parseInt(provinceId, 10) : undefined,
      cityId: cityId ? parseInt(cityId, 10) : undefined,
      districtId: districtId ? parseInt(districtId, 10) : undefined,
      neighborhoodId: neighborhoodId ? parseInt(neighborhoodId, 10) : undefined,
      type,
      query,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
    return { success: true, data };
  }

  @Get(':slug')
  async getProfile(@Param('slug') slug: string) {
    const data = await this.tenantService.findBySlug(slug);
    return { success: true, data };
  }
}

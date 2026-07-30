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
import { SpecialistService } from './specialist.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole, DayOfWeek, ScheduleOverrideType } from '@beautyhub/shared';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsNumber,
  ValidateNested,
  IsEnum,
  IsBoolean,
  Matches,
  ArrayMinSize,
  MinLength,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

// ---- DTOs ----

class SpecialistServiceItemDto {
  @IsString() @IsNotEmpty()
  serviceId!: string;

  @IsInt() @Min(15)
  durationMinutes!: number;

  @IsNumber() @Min(0)
  price!: number;
}

class AddSpecialistDto {
  @IsString() @Matches(/^(\+98|0)?9\d{9}$/)
  phone!: string;

  @IsString() @IsNotEmpty() @MinLength(2)
  firstName!: string;

  @IsString() @IsNotEmpty() @MinLength(2)
  lastName!: string;

  @IsOptional() @IsString()
  bio?: string;

  @IsOptional() @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecialistServiceItemDto)
  services?: SpecialistServiceItemDto[];
}

class UpdateSpecialistDto {
  @IsOptional() @IsString() @MinLength(2)
  firstName?: string;

  @IsOptional() @IsString() @MinLength(2)
  lastName?: string;

  @IsOptional() @IsString()
  bio?: string;

  @IsOptional() @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecialistServiceItemDto)
  services?: SpecialistServiceItemDto[];
}

class WeeklyScheduleItemDto {
  @IsEnum(DayOfWeek)
  dayOfWeek!: DayOfWeek;

  @IsString() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime!: string;

  @IsString() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  endTime!: string;

  @IsBoolean()
  isActive!: boolean;
}

class SetWeeklyScheduleDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeeklyScheduleItemDto)
  @ArrayMinSize(1)
  schedules!: WeeklyScheduleItemDto[];
}

class CreateOverrideDto {
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @IsEnum(ScheduleOverrideType)
  type!: ScheduleOverrideType;

  @IsOptional() @IsString() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime?: string;

  @IsOptional() @IsString() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  endTime?: string;

  @IsOptional() @IsString()
  reason?: string;
}

@Controller('specialists')
export class SpecialistController {
  constructor(private readonly specialistService: SpecialistService) {}

  // ============================================
  // Profile Management (Receptionist)
  // ============================================

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  @HttpCode(HttpStatus.CREATED)
  async addSpecialist(
    @CurrentUser() user: { tenantId: string },
    @Body() body: AddSpecialistDto,
  ) {
    const data = await this.specialistService.addSpecialist(user.tenantId, body);
    return { success: true, data };
  }

  // ============================================
  // Public: List specialists for a tenant
  // ============================================

  @Get('public')
  async listSpecialistsPublic(
    @Query('tenantId') tenantId: string,
    @Query('serviceIds') serviceIdsStr?: string,
  ) {
    let serviceIds: string[] = [];
    if (serviceIdsStr) {
      serviceIds = serviceIdsStr.split(',').map(s => s.trim()).filter(Boolean);
    }
    const data = await this.specialistService.listSpecialists(tenantId, serviceIds);
    return { success: true, data };
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async listSpecialists(
    @CurrentUser() user: { tenantId: string },
    @Query('serviceIds') serviceIdsStr?: string,
  ) {
    let serviceIds: string[] = [];
    if (serviceIdsStr) {
      serviceIds = serviceIdsStr.split(',').map(s => s.trim()).filter(Boolean);
    }
    const data = await this.specialistService.listSpecialists(user.tenantId, serviceIds);
    return { success: true, data };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getSpecialist(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    const data = await this.specialistService.getSpecialist(user.tenantId, id);
    return { success: true, data };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  async updateSpecialist(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
    @Body() body: UpdateSpecialistDto,
  ) {
    const data = await this.specialistService.updateSpecialist(user.tenantId, id, body);
    return { success: true, data };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  async deleteSpecialist(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    await this.specialistService.deleteSpecialist(user.tenantId, id);
    return { success: true, message: 'متخصص غیرفعال شد' };
  }

  // ============================================
  // Weekly Schedule
  // ============================================

  @Post(':id/schedule')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  @HttpCode(HttpStatus.OK)
  async setWeeklySchedule(
    @CurrentUser() user: { tenantId: string; role: UserRole; userId: string },
    @Param('id') id: string,
    @Body() body: SetWeeklyScheduleDto,
  ) {
    const data = await this.specialistService.setWeeklySchedule(
      user.tenantId,
      id,
      body.schedules,
      user.userId,
      user.role
    );
    return { success: true, data };
  }

  @Get(':id/schedule')
  @UseGuards(JwtAuthGuard)
  async getWeeklySchedule(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    const data = await this.specialistService.getWeeklySchedule(user.tenantId, id);
    return { success: true, data };
  }

  // ============================================
  // Schedule Overrides
  // ============================================

  @Post(':id/overrides')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  @HttpCode(HttpStatus.CREATED)
  async createOverride(
    @CurrentUser() user: { tenantId: string; role: UserRole; userId: string },
    @Param('id') id: string,
    @Body() body: CreateOverrideDto,
  ) {
    const data = await this.specialistService.createOverride(user.tenantId, id, body, user.userId, user.role);
    return { success: true, data };
  }

  @Get(':id/overrides')
  @UseGuards(JwtAuthGuard)
  async listOverrides(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
    @Query('from') fromDate?: string,
  ) {
    const data = await this.specialistService.listOverrides(user.tenantId, id, fromDate);
    return { success: true, data };
  }

  @Delete('overrides/:overrideId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async deleteOverride(
    @CurrentUser() user: { tenantId: string; role: UserRole; userId: string },
    @Param('overrideId') overrideId: string,
  ) {
    await this.specialistService.deleteOverride(user.tenantId, overrideId, user.userId, user.role);
    return { success: true, message: 'استثنا حذف شد' };
  }

  // ============================================
  // Availability (Public)
  // ============================================

  @Get(':id/availability')
  async getAvailability(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('date') date: string,
    @Query('duration', ParseIntPipe) duration: number,
    @Query('clientId') clientId?: string,
  ) {
    const data = await this.specialistService.getAvailableSlots(
      tenantId,
      id,
      date,
      duration,
      clientId,
    );
    return { success: true, data };
  }
}

import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { BookingService } from './booking.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole, AppointmentStatus } from '@beautyhub/shared';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsEnum,
  IsBoolean,
  ValidateNested,
  ArrayMinSize,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

// ---- DTOs ----

class WalkInClientDto {
  @IsString() @IsNotEmpty()
  phone!: string;

  @IsString() @IsNotEmpty() @MinLength(2)
  firstName!: string;

  @IsString() @IsNotEmpty() @MinLength(2)
  lastName!: string;
}

class CreateAppointmentDto {
  @IsString() @IsNotEmpty()
  specialistId!: string;

  @IsArray() @ArrayMinSize(1)
  @IsString({ each: true })
  serviceIds!: string[];

  @IsString() @IsNotEmpty()
  startTime!: string;

  @IsOptional() @IsBoolean()
  isWalkIn?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => WalkInClientDto)
  walkInClient?: WalkInClientDto;

  @IsOptional() @IsString()
  notes?: string;
}

class UpdateStatusDto {
  @IsEnum(AppointmentStatus)
  status!: AppointmentStatus;

  @IsOptional() @IsString()
  cancelReason?: string;
}

@Controller('appointments')
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  // ============================================
  // Create Appointment
  // ============================================

  /** Client booking (online) */
  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createAppointment(
    @CurrentUser() user: { userId: string; tenantId: string | null },
    @Body() body: CreateAppointmentDto,
    @Query('tenantId') tenantId: string, // Client passes tenant via query
  ) {
    const data = await this.bookingService.createAppointment(
      tenantId,
      user.userId,
      body,
    );
    return { success: true, message: 'نوبت شما ثبت شد و در انتظار تایید است', data };
  }

  /** Walk-in booking (receptionist) */
  @Post('walk-in')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST)
  @HttpCode(HttpStatus.CREATED)
  async createWalkIn(
    @CurrentUser() user: { userId: string; tenantId: string | null },
    @Body() body: CreateAppointmentDto,
  ) {
    if (!user.tenantId) {
      throw new BadRequestException(
        'حساب شما به کسب‌وکاری متصل نیست. لطفاً دوباره وارد شوید.',
      );
    }
    const data = await this.bookingService.createAppointment(
      user.tenantId,
      user.userId,
      { ...body, isWalkIn: true },
    );
    return { success: true, message: 'نوبت حضوری ثبت شد', data };
  }

  // ============================================
  // Status Management (Staff)
  // ============================================

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async updateStatus(
    @CurrentUser() user: { userId: string; tenantId: string },
    @Param('id') id: string,
    @Body() body: UpdateStatusDto,
  ) {
    const data = await this.bookingService.updateStatus(
      user.tenantId,
      id,
      body.status,
      user.userId,
      body.cancelReason,
    );
    return { success: true, data };
  }

  /** Client-only: request cancellation of their own appointment */
  @Post(':id/cancel-request')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async requestCancellation(
    @CurrentUser() user: { userId: string },
    @Param('id') id: string,
    @Body('reason') reason?: string,
  ) {
    const data = await this.bookingService.requestCancellation(
      user.userId,
      id,
      reason,
    );
    return { success: true, message: 'درخواست لغو نوبت شما ثبت شد و در انتظار بررسی است.', data };
  }

  // ============================================
  // List & Detail (Staff)
  // ============================================

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async listAppointments(
    @CurrentUser() user: { tenantId: string },
    @Query('status') status?: AppointmentStatus,
    @Query('specialistId') specialistId?: string,
    @Query('date') date?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.bookingService.listAppointments(user.tenantId, {
      status,
      specialistId,
      date,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
    return { success: true, data };
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  async getMyAppointments(
    @CurrentUser() user: { userId: string },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.bookingService.getClientAppointments(
      user.userId,
      page ? parseInt(page, 10) : undefined,
      limit ? parseInt(limit, 10) : undefined,
    );
    return { success: true, data };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getAppointment(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    const data = await this.bookingService.getAppointment(user.tenantId, id);
    return { success: true, data };
  }
}

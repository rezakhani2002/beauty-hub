import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole, PaymentMethod } from '@beautyhub/shared';
import { IsString, IsNotEmpty, IsEnum, IsNumber, Min } from 'class-validator';

class RecordPaymentDto {
  @IsString() @IsNotEmpty()
  appointmentId!: string;

  @IsNumber() @Min(0)
  amount!: number;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;
}

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST)
  @HttpCode(HttpStatus.CREATED)
  async recordPayment(
    @CurrentUser() user: { tenantId: string },
    @Body() body: RecordPaymentDto,
  ) {
    const data = await this.paymentService.recordPayment(
      user.tenantId,
      body.appointmentId,
      body.amount,
      body.paymentMethod,
    );
    return { success: true, message: 'پرداخت ثبت شد', data };
  }

  @Get('daily')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST)
  async getDailyReceipts(
    @CurrentUser() user: { tenantId: string },
    @Query('date') date: string,
  ) {
    const data = await this.paymentService.getDailyReceipts(user.tenantId, date);
    return { success: true, data };
  }
}

import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards, Get, Patch, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '@/prisma/prisma.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { IsString, IsNotEmpty, Matches } from 'class-validator';
import { IRAN_PHONE_REGEX, normalizeIranPhone, Gender } from '@beautyhub/shared';

// DTOs defined here for validation since shared interfaces don't have class-validator decorators
class SendOtpRequest {
  @IsString()
  @IsNotEmpty({ message: 'شماره موبایل الزامی است' })
  @Matches(IRAN_PHONE_REGEX, { message: 'شماره موبایل نامعتبر است' })
  phone!: string;
}

class VerifyOtpRequest {
  @IsString()
  @IsNotEmpty({ message: 'شماره موبایل الزامی است' })
  @Matches(IRAN_PHONE_REGEX, { message: 'شماره موبایل نامعتبر است' })
  phone!: string;

  @IsString()
  @IsNotEmpty({ message: 'کد تایید الزامی است' })
  code!: string;
}

class RefreshTokenRequest {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

class UpdateProfileRequest {
  @IsString()
  @IsNotEmpty({ message: 'نام الزامی است' })
  firstName!: string;

  @IsString()
  @IsNotEmpty({ message: 'نام خانوادگی الزامی است' })
  lastName!: string;

  @IsString()
  @IsNotEmpty({ message: 'جنسیت الزامی است' })
  gender!: Gender;
}

class RequestPhoneChangeDto {
  @IsString()
  @IsNotEmpty({ message: 'شماره موبایل جدید الزامی است' })
  @Matches(IRAN_PHONE_REGEX, { message: 'شماره موبایل نامعتبر است' })
  newPhone!: string;
}

class ConfirmPhoneChangeDto {
  @IsString()
  @IsNotEmpty({ message: 'شماره موبایل جدید الزامی است' })
  @Matches(IRAN_PHONE_REGEX, { message: 'شماره موبایل نامعتبر است' })
  newPhone!: string;

  @IsString()
  @IsNotEmpty({ message: 'کد تایید الزامی است' })
  code!: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('otp/send')
  @HttpCode(HttpStatus.OK)
  async sendOtp(@Body() body: SendOtpRequest) {
    await this.authService.sendOtp(body.phone);
    return { success: true, message: 'کد تایید ارسال شد' };
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() body: VerifyOtpRequest) {
    const tokens = await this.authService.verifyOtp(body.phone, body.code);
    return { success: true, data: tokens };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async refreshTokens(@Req() req: any, @Body() body: RefreshTokenRequest) {
    // req.user comes from JwtStrategy
    const tokens = await this.authService.refreshTokens(req.user.userId, body.refreshToken);
    return { success: true, data: tokens };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@Req() req: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
        gender: true,
        role: true,
        isActive: true,
        tenantId: true,
        createdAt: true,
        tenant: {
          select: {
            isVerified: true,
          }
        },
        specialistProfile: {
          select: {
            id: true
          }
        }
      },
    });

    return { success: true, data: user };
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  async updateProfile(@Req() req: any, @Body() body: UpdateProfileRequest) {
    const user = await this.prisma.user.update({
      where: { id: req.user.userId },
      data: {
        firstName: body.firstName,
        lastName: body.lastName,
        gender: body.gender,
      },
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
        gender: true,
        role: true,
        isActive: true,
        tenantId: true,
      },
    });
    return { success: true, data: user };
  }

  @Post('me/request-phone-change')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async requestPhoneChange(@Req() req: any, @Body() body: RequestPhoneChangeDto) {
    await this.authService.requestPhoneChange(req.user.userId, body.newPhone);
    return { success: true, message: 'کد تایید به شماره جدید ارسال شد' };
  }

  @Post('me/confirm-phone-change')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async confirmPhoneChange(@Req() req: any, @Body() body: ConfirmPhoneChangeDto) {
    await this.authService.confirmPhoneChange(req.user.userId, body.newPhone, body.code);
    return { success: true, message: 'شماره موبایل با موفقیت تغییر کرد. لطفاً مجدداً وارد شوید.' };
  }
}

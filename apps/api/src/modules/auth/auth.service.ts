import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@/prisma/prisma.service';
import { SmsService } from '@/modules/sms/sms.service';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { 
  OTP_CODE_LENGTH, 
  OTP_EXPIRATION_SECONDS, 
  OTP_MAX_ATTEMPTS,
  normalizeIranPhone,
  isValidIranPhone,
  UserRole,
  AuthTokens
} from '@beautyhub/shared';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly smsService: SmsService,
    private readonly configService: ConfigService,
  ) {}

  /** Generate a random numeric OTP */
  private generateOtp(): string {
    let otp = '';
    for (let i = 0; i < OTP_CODE_LENGTH; i++) {
      otp += Math.floor(Math.random() * 10).toString();
    }
    // Hardcode for easier local testing
    if (process.env.NODE_ENV === 'development') {
        return '12345';
    }
    return otp;
  }

  /** Step 1: Send OTP to phone number */
  async sendOtp(rawPhone: string): Promise<void> {
    const phone = normalizeIranPhone(rawPhone);
    if (!isValidIranPhone(phone)) {
      throw new BadRequestException('شماره موبایل نامعتبر است');
    }

    // Check for recent unverified OTP to prevent spam
    const recentOtp = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        verified: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (recentOtp) {
      throw new BadRequestException('یک کد تایید فعال قبلاً برای شما ارسال شده است. لطفا چند دقیقه صبر کنید.');
    }

    const code = this.generateOtp();
    const hashedCode = await bcrypt.hash(code, 10);
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + OTP_EXPIRATION_SECONDS);

    // Save OTP to DB
    await this.prisma.otpCode.create({
      data: {
        phone,
        code: hashedCode,
        expiresAt,
      },
    });

    // Send SMS
    const sent = await this.smsService.sendOtp(phone, code);
    if (!sent) {
      throw new BadRequestException('خطا در ارسال پیامک. لطفاً مجدداً تلاش کنید.');
    }
  }

  /** Step 2: Verify OTP and return JWT */
  async verifyOtp(rawPhone: string, code: string): Promise<AuthTokens & { user: any }> {
    const phone = normalizeIranPhone(rawPhone);
    
    // Find latest OTP
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: { phone },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new BadRequestException('کد تاییدی برای این شماره یافت نشد');
    }

    if (otpRecord.verified) {
      throw new BadRequestException('این کد قبلاً استفاده شده است');
    }

    if (new Date() > otpRecord.expiresAt) {
      throw new BadRequestException('کد تایید منقضی شده است');
    }

    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      throw new BadRequestException('تعداد دفعات مجاز وارد کردن کد به پایان رسیده است');
    }

    const isMatch = await bcrypt.compare(code, otpRecord.code);
    
    if (!isMatch) {
      // Increment attempts
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('کد تایید اشتباه است');
    }

    // Mark as verified
    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    let user = await this.prisma.user.findUnique({ 
      where: { phone },
      include: {
        tenant: {
          select: { isVerified: true }
        },
        specialistProfile: {
          select: { id: true }
        }
      }
    });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          phone,
          role: UserRole.CLIENT, // Default role
        },
        include: {
          tenant: {
            select: { isVerified: true }
          },
          specialistProfile: {
            select: { id: true }
          }
        }
      });
    }

    if (!user.isActive) {
      throw new UnauthorizedException('حساب کاربری شما غیرفعال شده است');
    }

    const tokens = await this.generateTokens(user.id, user.role as unknown as UserRole, user.tenantId);
    return { ...tokens, user };
  }

  /** Generate Access and Refresh tokens */
  private async generateTokens(userId: string, role: UserRole, tenantId: string | null): Promise<AuthTokens> {
    const payload = { sub: userId, role, tenantId };
    
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION') as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION') as any,
      }),
    ]);

    // Save refresh token to user (should be hashed in a real prod app, but keeping it simple for MVP)
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashedRefreshToken },
    });

    return { accessToken, refreshToken };
  }

  /** Refresh token flow */
  async refreshTokens(userId: string, refreshToken: string): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    
    if (!user || !user.refreshToken) {
      throw new UnauthorizedException('دسترسی غیرمجاز');
    }

    const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isMatch) {
      throw new UnauthorizedException('دسترسی غیرمجاز');
    }

    return this.generateTokens(user.id, user.role as unknown as UserRole, user.tenantId);
  }

  /** Step 1 of phone change: send OTP to the NEW phone */
  async requestPhoneChange(userId: string, rawNewPhone: string): Promise<void> {
    const newPhone = normalizeIranPhone(rawNewPhone);
    if (!isValidIranPhone(newPhone)) {
      throw new BadRequestException('شماره موبایل نامعتبر است');
    }

    // Check new phone not already taken
    const existing = await this.prisma.user.findUnique({ where: { phone: newPhone } });
    if (existing) {
      throw new BadRequestException('این شماره موبایل قبلاً در سیستم ثبت شده است');
    }

    // Reuse existing OTP infrastructure — send OTP to new phone
    await this.sendOtp(newPhone);
  }

  /** Step 2 of phone change: verify OTP and update phone */
  async confirmPhoneChange(userId: string, rawNewPhone: string, code: string): Promise<void> {
    const newPhone = normalizeIranPhone(rawNewPhone);

    // Find and validate OTP for the new phone (same logic as verifyOtp but without login)
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: { phone: newPhone },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) throw new BadRequestException('کد تاییدی برای این شماره یافت نشد');
    if (otpRecord.verified) throw new BadRequestException('این کد قبلاً استفاده شده است');
    if (new Date() > otpRecord.expiresAt) throw new BadRequestException('کد تایید منقضی شده است');
    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) throw new BadRequestException('تعداد دفعات مجاز وارد کردن کد به پایان رسیده است');

    const isMatch = await bcrypt.compare(code, otpRecord.code);
    if (!isMatch) {
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('کد تایید اشتباه است');
    }

    // Mark OTP as used
    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    // Update user's phone
    await this.prisma.user.update({
      where: { id: userId },
      data: { phone: newPhone },
    });
  }
}

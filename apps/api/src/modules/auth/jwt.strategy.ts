import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@beautyhub/shared';
import { PrismaService } from '@/prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  role: UserRole;
  tenantId: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET') || 'fallback_secret',
    });
  }

  async validate(payload: JwtPayload) {
    // Always refresh tenantId and role from the DB so stale JWT claims
    // (e.g., tenantId was null at login but assigned later) never cause failures.
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { tenantId: true, role: true },
    });

    return {
      userId: payload.sub,
      role: (user?.role ?? payload.role) as UserRole,
      tenantId: user?.tenantId ?? payload.tenantId,
    };
  }
}

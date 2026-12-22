import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { LoginInput, PublicRegisterInput, UserRole } from '@stylehub/shared';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

export const USER_SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  profileImage: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  customerProfile: true,
} as const;

interface TokenMetadata {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private parseExpiryToMs(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;
    const value = Number(match[1]);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return value * (multipliers[unit] ?? 1000);
  }

  private async issueTokenPair(
    user: { id: string; email: string; role: PrismaUserRole; name: string },
    meta?: TokenMetadata,
  ) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    const accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET')!;
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET')!;
    const accessExpiresSec = Math.floor(
      this.parseExpiryToMs(this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m') /
        1000,
    );
    const refreshExpiresMs = this.parseExpiryToMs(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
    );
    const refreshExpiresSec = Math.floor(refreshExpiresMs / 1000);

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresSec,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        jwtid: randomUUID(),
        expiresIn: refreshExpiresSec,
      }),
    ]);

    const expiresAt = new Date(Date.now() + refreshExpiresMs);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        userAgent: meta?.userAgent,
        ipAddress: meta?.ipAddress,
      },
    });

    return { accessToken, refreshToken, refreshExpiresAt: expiresAt };
  }

  async register(input: PublicRegisterInput, meta?: TokenMetadata) {
    // Defense-in-depth: never allow ADMIN or WORKER via public registration
    if (
      input.role !== UserRole.CUSTOMER &&
      input.role !== UserRole.SALON_OWNER
    ) {
      throw new ForbiddenException(
        'Public registration is only permitted for Customer and Salon Owner accounts',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(input.password);
    const prismaRole =
      input.role === UserRole.SALON_OWNER
        ? PrismaUserRole.SALON_OWNER
        : PrismaUserRole.CUSTOMER;

    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        phone: input.phone,
        passwordHash,
        role: prismaRole,
        ...(prismaRole === PrismaUserRole.CUSTOMER
          ? { customerProfile: { create: {} } }
          : {}),
      },
      select: USER_SAFE_SELECT,
    });

    const tokens = await this.issueTokenPair(user, meta);

    return {
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async login(input: LoginInput, meta?: TokenMetadata) {
    const userWithHash = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: {
        customerProfile: true,
      },
    });

    if (!userWithHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await argon2.verify(userWithHash.passwordHash, input.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!userWithHash.isActive) {
      throw new ForbiddenException(
        'Your account has been deactivated. Please contact StyleHub support.',
      );
    }

    const { passwordHash: _removed, ...safeUser } = userWithHash;
    const tokens = await this.issueTokenPair(safeUser, meta);

    return {
      user: safeUser,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async refresh(rawRefreshToken: string | undefined, meta?: TokenMetadata) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET')!;
    let decoded: { sub: string };
    try {
      decoded = await this.jwtService.verifyAsync<{ sub: string }>(rawRefreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: USER_SAFE_SELECT,
        },
      },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Refresh token session not found');
    }

    // Reuse detection: if a previously revoked token is presented again, revoke all user sessions
    if (storedToken.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: decoded.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected. Please log in again.');
    }

    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token has expired. Please log in again.');
    }

    if (!storedToken.user.isActive) {
      throw new ForbiddenException('Account is inactive');
    }

    // Rotate refresh token
    const rotated=await this.prisma.refreshToken.updateMany({
      where: { id: storedToken.id,revokedAt:null },
      data: { revokedAt: new Date() },
    });
    if(!rotated.count)throw new UnauthorizedException('Session was already refreshed');

    const tokens = await this.issueTokenPair(storedToken.user, meta);

    return {
      user: storedToken.user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async logout(rawRefreshToken: string | undefined) {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { loggedOut: true };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_SAFE_SELECT,
        workerProfile: {
          include: {
            salon: {
              include: { workingHours: true },
            },
          },
        },
        ownedSalons: {
          select: {
            id: true,
            name: true,
            verificationStatus: true,
            city: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User account not found');
    }

    return user;
  }
}

import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { UserRole } from '@stylehub/shared';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';

describe('AuthService Unit Tests', () => {
  let authService: AuthService;
  let mockPrisma: any;
  let jwtService: JwtService;
  let configService: ConfigService;

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    jwtService = new JwtService({});
    configService = new ConfigService({
      JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-characters',
      JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-characters',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
    });

    authService = new AuthService(mockPrisma, jwtService, configService);
  });

  it('registers a customer with Argon2 password hash and issues tokens', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockImplementation(async ({ data }: any) => ({
      id: 'user-1',
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      profileImage: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      customerProfile: { id: 'cp-1', userId: 'user-1' },
    }));
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });

    const result = await authService.register({
      name: 'Claire Bennett',
      email: 'claire@example.com',
      phone: '+1 555 123 4567',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: UserRole.CUSTOMER,
      acceptTerms: true,
    });

    expect(result.user.role).toBe(PrismaUserRole.CUSTOMER);
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();

    const createCall = mockPrisma.user.create.mock.calls[0][0];
    expect(createCall.data.passwordHash).not.toBe('Password123');
    expect(await argon2.verify(createCall.data.passwordHash, 'Password123')).toBe(true);
  });

  it('blocks public registration as ADMIN or WORKER', async () => {
    await expect(
      authService.register({
        name: 'Rogue Admin',
        email: 'rogue@example.com',
        phone: '+1 555 000 0000',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: UserRole.ADMIN as any,
        acceptTerms: true,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws ConflictException when email already exists', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing-id' });
    await expect(
      authService.register({
        name: 'Duplicate',
        email: 'dup@example.com',
        phone: '+1 555 123 4567',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: UserRole.SALON_OWNER,
        acceptTerms: true,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects login for invalid password and inactive accounts', async () => {
    const hash = await argon2.hash('CorrectPass123');
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'owner@example.com',
      name: 'Owner',
      role: PrismaUserRole.SALON_OWNER,
      passwordHash: hash,
      isActive: true,
    });

    await expect(
      authService.login({ email: 'owner@example.com', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'owner@example.com',
      name: 'Owner',
      role: PrismaUserRole.SALON_OWNER,
      passwordHash: hash,
      isActive: false,
    });

    await expect(
      authService.login({ email: 'owner@example.com', password: 'CorrectPass123' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('detects refresh token reuse and revokes all active tokens for user', async () => {
    const rawToken = await jwtService.signAsync(
      { sub: 'user-9', email: 'u@e.com', role: UserRole.CUSTOMER, name: 'U' },
      { secret: 'test-refresh-secret-minimum-32-characters', expiresIn: '7d' },
    );

    mockPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-revoked',
      userId: 'user-9',
      revokedAt: new Date(Date.now() - 10000),
      expiresAt: new Date(Date.now() + 100000),
      user: { id: 'user-9', isActive: true },
    });

    await expect(authService.refresh(rawToken)).rejects.toThrow(UnauthorizedException);
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-9', revokedAt: null },
      }),
    );
  });
});

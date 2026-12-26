import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { UserRole } from '@stylehub/shared';
import * as argon2 from 'argon2';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

describe('AuthService Unit Tests', () => {
  let authService: AuthService;
  let mockPrisma: any;
  let mockMailService: any;
  let jwtService: JwtService;
  let configService: ConfigService;

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      emailVerificationToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<unknown>) => cb(mockPrisma)),
    };

    mockMailService = {
      sendPasswordResetEmail: jest.fn().mockResolvedValue({ provider: 'console', delivered: true }),
      sendEmailVerificationEmail: jest.fn().mockResolvedValue({ provider: 'console', delivered: true }),
    };

    jwtService = new JwtService({});
    configService = new ConfigService({
      JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-characters',
      JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-characters',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
    });

    authService = new AuthService(mockPrisma, jwtService, configService, mockMailService);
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

  it('stores hashed password reset tokens and emails raw token on forgotPassword', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-10',
      name: 'Taylor',
      email: 'taylor@example.com',
      isActive: true,
    });
    mockPrisma.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.passwordResetToken.create.mockResolvedValue({ id: 'prt-1' });

    const result = await authService.forgotPassword({ email: 'taylor@example.com' });
    expect(result).toEqual({ requested: true });
    expect(mockMailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);

    const [, , rawToken] = mockMailService.sendPasswordResetEmail.mock.calls[0];
    const createCall = mockPrisma.passwordResetToken.create.mock.calls[0][0];
    expect(createCall.data.tokenHash).not.toBe(rawToken);
    expect(createCall.data.tokenHash).toBe(createHash('sha256').update(rawToken).digest('hex'));
    expect(createCall.data.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('returns generic success on forgotPassword without leaking unknown accounts', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    const result = await authService.forgotPassword({ email: 'nobody@example.com' });
    expect(result).toEqual({ requested: true });
    expect(mockPrisma.passwordResetToken.create).not.toHaveBeenCalled();
    expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('resets password, marks token used, and revokes all active refresh tokens', async () => {
    const rawToken = 'valid-raw-reset-token';
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    mockPrisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'prt-1',
      userId: 'user-10',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      usedAt: null,
    });
    mockPrisma.passwordResetToken.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.user.update.mockResolvedValue({ id: 'user-10' });
    mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });

    const result = await authService.resetPassword({
      token: rawToken,
      password: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    });

    expect(result).toEqual({ reset: true });
    expect(mockPrisma.passwordResetToken.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tokenHash } }),
    );
    const updateUserCall = mockPrisma.user.update.mock.calls[0][0];
    expect(await argon2.verify(updateUserCall.data.passwordHash, 'NewPassword123')).toBe(true);
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-10', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      }),
    );
  });

  it('rejects expired or already-used password reset tokens', async () => {
    mockPrisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'prt-used',
      userId: 'user-10',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      usedAt: new Date(),
    });

    await expect(
      authService.resetPassword({
        token: 'used-token',
        password: 'NewPassword123',
        confirmPassword: 'NewPassword123',
      }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'prt-expired',
      userId: 'user-10',
      expiresAt: new Date(Date.now() - 1000),
      usedAt: null,
    });

    await expect(
      authService.resetPassword({
        token: 'expired-token',
        password: 'NewPassword123',
        confirmPassword: 'NewPassword123',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('verifies email with a single-use token and sets emailVerifiedAt', async () => {
    const rawToken = 'valid-verify-token';
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    mockPrisma.emailVerificationToken.findUnique.mockResolvedValue({
      id: 'evt-1',
      userId: 'user-11',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      usedAt: null,
    });
    mockPrisma.emailVerificationToken.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.user.update.mockResolvedValue({ id: 'user-11' });

    const result = await authService.verifyEmail(rawToken);
    expect(result).toEqual({ verified: true });
    expect(mockPrisma.emailVerificationToken.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tokenHash } }),
    );
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-11' },
        data: { emailVerifiedAt: expect.any(Date) },
      }),
    );
  });

  it('resends verification only for unverified active accounts and always returns requested: true', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-12',
      name: 'Verified User',
      email: 'verified@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
    });

    const verifiedRes = await authService.resendVerification({ email: 'verified@example.com' });
    expect(verifiedRes).toEqual({ requested: true });
    expect(mockMailService.sendEmailVerificationEmail).not.toHaveBeenCalled();

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-13',
      name: 'Unverified User',
      email: 'new@example.com',
      isActive: true,
      emailVerifiedAt: null,
    });
    mockPrisma.emailVerificationToken.updateMany.mockResolvedValue({ count: 0 });
    mockPrisma.emailVerificationToken.create.mockResolvedValue({ id: 'evt-2' });

    const unverifiedRes = await authService.resendVerification({ email: 'new@example.com' });
    expect(unverifiedRes).toEqual({ requested: true });
    expect(mockMailService.sendEmailVerificationEmail).toHaveBeenCalledTimes(1);
  });
});

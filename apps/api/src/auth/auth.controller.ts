import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  ForgotPasswordInput,
  forgotPasswordSchema,
  LoginInput,
  loginSchema,
  PublicRegisterInput,
  publicRegisterSchema,
  ResendVerificationInput,
  resendVerificationSchema,
  ResetPasswordInput,
  resetPasswordSchema,
  VerifyEmailInput,
  verifyEmailSchema,
} from '@stylehub/shared';
import { Request, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

const REFRESH_COOKIE_NAME = 'stylehub_refresh_token';
const SESSION_HINT_COOKIE_NAME = 'stylehub_session_hint';
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setRefreshCookie(res: Response, token: string) {
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
    // Non-sensitive hint so the browser knows whether attempting /auth/refresh is worthwhile
    res.cookie(SESSION_HINT_COOKIE_NAME, '1', {
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
  }

  private clearRefreshCookie(res: Response) {
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.clearCookie(SESSION_HINT_COOKIE_NAME, {
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
    });
  }

  private extractMeta(req: Request) {
    return {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    };
  }

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register a Customer or Salon Owner account' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'email', 'phone', 'password', 'confirmPassword', 'role', 'acceptTerms'],
      properties: {
        name: { type: 'string', example: 'Aria Vance' },
        email: { type: 'string', example: 'aria@example.com' },
        phone: { type: 'string', example: '+1 555 234 5678' },
        password: { type: 'string', example: 'Password123' },
        confirmPassword: { type: 'string', example: 'Password123' },
        role: { type: 'string', enum: ['CUSTOMER', 'SALON_OWNER'] },
        acceptTerms: { type: 'boolean', example: true },
      },
    },
  })
  async register(
    @Body(new ZodValidationPipe(publicRegisterSchema)) body: PublicRegisterInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(body, this.extractMeta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return {
      message: 'Account created successfully',
      data: { user: result.user, accessToken: result.accessToken },
    };
  }

  @Public()
  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and issue JWT tokens' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', example: 'claire.bennett@example.com' },
        password: { type: 'string', example: 'StyleHub123!' },
      },
    },
  })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(body, this.extractMeta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return {
      message: 'Signed in successfully',
      data: { user: result.user, accessToken: result.accessToken },
    };
  }

  @Public()
  @Get('session')
  @ApiOperation({ summary: 'Check whether a refresh session cookie is present without triggering 401' })
  sessionHint(@Req() req: Request) {
    const hasSession = Boolean(req.cookies?.[REFRESH_COOKIE_NAME]);
    return {
      data: { hasSession },
    };
  }

  @Public()
  @Post('refresh')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and obtain a new access token' })
  async refresh(
    @Body() body: { refreshToken?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const token = cookieToken || body?.refreshToken;
    try {
      const result = await this.authService.refresh(token, this.extractMeta(req));
      this.setRefreshCookie(res, result.refreshToken);
      return {
        message: 'Session refreshed',
        data: { user: result.user, accessToken: result.accessToken },
      };
    } catch (error) {
      this.clearRefreshCookie(res);
      throw error;
    }
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Request a password reset email (always returns a generic success message)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email'],
      properties: {
        email: { type: 'string', example: 'claire.bennett@example.com' },
      },
    },
  })
  async forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput,
  ) {
    const data = await this.authService.forgotPassword(body);
    return {
      message: 'If an account exists for that email address, we have sent password reset instructions.',
      data,
    };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Reset account password using a single-use token and revoke all sessions' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token', 'password', 'confirmPassword'],
      properties: {
        token: { type: 'string' },
        password: { type: 'string', example: 'NewPassword123' },
        confirmPassword: { type: 'string', example: 'NewPassword123' },
      },
    },
  })
  async resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = await this.authService.resetPassword(body);
    this.clearRefreshCookie(res);
    return {
      message: 'Your password has been reset. Please sign in with your new password.',
      data,
    };
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Verify an email address using a single-use verification token' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: {
        token: { type: 'string' },
      },
    },
  })
  async verifyEmail(@Body(new ZodValidationPipe(verifyEmailSchema)) body: VerifyEmailInput) {
    const data = await this.authService.verifyEmail(body.token);
    return {
      message: 'Your email address has been verified.',
      data,
    };
  }

  @Public()
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Resend an email verification link (always returns a generic success message)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'claire.bennett@example.com' },
      },
    },
  })
  async resendVerification(
    @Body(new ZodValidationPipe(resendVerificationSchema)) body: ResendVerificationInput,
    @Req() req: Request,
  ) {
    const authenticatedUser = req.user as { id?: string } | undefined;
    const data = await this.authService.resendVerification({
      userId: authenticatedUser?.id,
      email: body.email,
    });
    return {
      message: 'If your account exists and requires verification, a verification link has been sent.',
      data,
    };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke refresh token and clear session cookie' })
  async logout(
    @Body() body: { refreshToken?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const token = cookieToken || body?.refreshToken;
    await this.authService.logout(token);
    this.clearRefreshCookie(res);
    return {
      message: 'Logged out successfully',
      data: { loggedOut: true },
    };
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Retrieve current authenticated user profile' })
  async me(@CurrentUser('id') userId: string) {
    const user = await this.authService.getMe(userId);
    return {
      data: user,
    };
  }
}

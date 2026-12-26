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
  LoginInput,
  loginSchema,
  PublicRegisterInput,
  publicRegisterSchema,
} from '@stylehub/shared';
import { Request, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

const REFRESH_COOKIE_NAME = 'stylehub_refresh_token';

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
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private clearRefreshCookie(res: Response) {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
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
    const result = await this.authService.refresh(token, this.extractMeta(req));
    this.setRefreshCookie(res, result.refreshToken);
    return {
      message: 'Session refreshed',
      data: { user: result.user, accessToken: result.accessToken },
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

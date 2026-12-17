import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RegisterDeviceTokenInput, registerDeviceTokenSchema } from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth('access-token')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for the authenticated user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean })
  async list(
    @CurrentUser() user: RequestUser,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('unreadOnly') unreadOnly?: string,
  ) {
    return this.notificationsService.listForUser(
      user.id,
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
      unreadOnly === 'true',
    );
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async unreadCount(@CurrentUser() user: RequestUser) {
    const data = await this.notificationsService.getUnreadCount(user.id);
    return { data };
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  async markAsRead(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ) {
    const data = await this.notificationsService.markAsRead(user.id, id);
    return { data };
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllAsRead(@CurrentUser() user: RequestUser) {
    const data = await this.notificationsService.markAllAsRead(user.id);
    return { message: 'All notifications marked as read', data };
  }

  @Post('device-token')
  @ApiOperation({ summary: 'Register an FCM push notification token' })
  async registerDeviceToken(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(registerDeviceTokenSchema))
    body: RegisterDeviceTokenInput,
  ) {
    const data = await this.notificationsService.registerDeviceToken(user.id, body);
    return { message: 'Device token registered', data };
  }
}

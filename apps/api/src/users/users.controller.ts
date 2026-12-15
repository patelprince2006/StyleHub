import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UpdateProfileInput, updateProfileSchema } from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated user profile and saved location' })
  async getProfile(@CurrentUser() user: RequestUser) {
    const profile = await this.usersService.getProfile(user.id);
    return { data: profile };
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update personal details, avatar URL, and saved address' })
  async updateProfile(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    const updated = await this.usersService.updateProfile(user.id, user.role, body);
    return {
      message: 'Profile updated successfully',
      data: updated,
    };
  }
}

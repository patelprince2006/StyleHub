import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CreateWorkerInput,
  createWorkerSchema,
  UpdateWorkerInput,
  updateWorkerSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WorkersService } from './workers.service';

@ApiTags('Workers')
@ApiBearerAuth('access-token')
@Controller('workers')
export class WorkersController {
  constructor(private readonly workersService: WorkersService) {}

  @Post()
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Create and assign a worker account to an owned salon' })
  async createWorker(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createWorkerSchema)) body: CreateWorkerInput,
  ) {
    const worker = await this.workersService.createWorker(user.id, body);
    return {
      message: 'Staff member created and assigned to your salon',
      data: worker,
    };
  }

  @Get('my-salon')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({
    summary:
      'Owners: list workers across owned salons. Workers: view own profile and assigned salon',
  })
  @ApiQuery({ name: 'salonId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false })
  async getMySalon(
    @CurrentUser() user: RequestUser,
    @Query('salonId') salonId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.workersService.getMySalonWorkers(
      { id: user.id, role: user.role },
      {
        salonId,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
        search,
      },
    );
  }

  @Patch(':id')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Update worker profile (owner of salon or worker self)' })
  async updateWorker(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateWorkerSchema)) body: UpdateWorkerInput,
  ) {
    const worker = await this.workersService.updateWorker(
      id,
      { id: user.id, role: user.role },
      body,
    );
    return {
      message: 'Worker profile updated successfully',
      data: worker,
    };
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  AssignWorkerServicesInput,
  assignWorkerServicesSchema,
  CreateWorkerInput,
  createWorkerSchema,
  UpdateWorkerInput,
  updateWorkerSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WorkersService } from './workers.service';

@ApiTags('Workers')
@Controller()
export class WorkersController {
  constructor(private readonly workersService: WorkersService) {}

  @Public()
  @Get('salons/:id/workers')
  @ApiOperation({ summary: 'List active workers and ratings for a salon' })
  async listSalonWorkers(
    @Param('id') salonId: string,
    @CurrentUser() user?: RequestUser,
  ) {
    const data = await this.workersService.listBySalonPublic(
      salonId,
      user ? { id: user.id, role: user.role } : undefined,
    );
    return { data };
  }

  @ApiBearerAuth('access-token')
  @Post('salons/:id/workers')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Create and assign a worker to the specified salon' })
  async createWorkerForSalon(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createWorkerSchema.omit({ salonId: true })))
    body: Omit<CreateWorkerInput, 'salonId'>,
  ) {
    const worker = await this.workersService.createWorker(user.id, {
      ...body,
      salonId,
    });
    return {
      message: 'Staff member created and assigned to your salon',
      data: worker,
    };
  }

  @ApiBearerAuth('access-token')
  @Post('workers')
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

  @ApiBearerAuth('access-token')
  @Get('workers/my-salon')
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

  @ApiBearerAuth('access-token')
  @Patch('workers/:id')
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

  @ApiBearerAuth('access-token')
  @Put('workers/:id/services')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Assign services to a worker' })
  async assignServices(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(assignWorkerServicesSchema))
    body: AssignWorkerServicesInput,
  ) {
    const data = await this.workersService.assignServices(
      id,
      user.id,
      body.serviceIds,
    );
    return { message: 'Worker services updated', data };
  }

  @ApiBearerAuth('access-token')
  @Delete('workers/:id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Remove or deactivate a worker' })
  async removeWorker(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
  ) {
    const data = await this.workersService.removeWorker(id, user.id);
    return { message: 'Worker removed from active roster', data };
  }
}

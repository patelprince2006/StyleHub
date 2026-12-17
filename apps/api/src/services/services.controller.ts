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
  AssignServiceWorkersInput,
  assignServiceWorkersSchema,
  CreateServiceInput,
  createServiceSchema,
  UpdateServiceInput,
  updateServiceSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ServicesService } from './services.service';

@ApiTags('Services')
@Controller()
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Public()
  @Get('services/popular')
  @ApiOperation({ summary: 'List popular services across approved salons' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async listPopular(@Query('limit') limit?: string) {
    const data = await this.servicesService.listPopularServices(
      limit ? Number(limit) : 8,
    );
    return { data };
  }

  @Public()
  @Get('salons/:id/services')
  @ApiOperation({ summary: 'List services offered by a salon' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  async listBySalon(
    @Param('id') salonId: string,
    @CurrentUser() user?: RequestUser,
    @Query('includeInactive') includeInactive?: string,
  ) {
    const data = await this.servicesService.listBySalon(
      salonId,
      user ? { id: user.id, role: user.role } : undefined,
      includeInactive === 'true',
    );
    return { data };
  }

  @ApiBearerAuth('access-token')
  @Post('salons/:id/services')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Create a new service for an owned salon' })
  async createService(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createServiceSchema)) body: CreateServiceInput,
  ) {
    const data = await this.servicesService.createService(salonId, user.id, body);
    return { message: 'Service created successfully', data };
  }

  @ApiBearerAuth('access-token')
  @Patch('services/:id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Update a service for an owned salon' })
  async updateService(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateServiceSchema)) body: UpdateServiceInput,
  ) {
    const data = await this.servicesService.updateService(id, user.id, body);
    return { message: 'Service updated successfully', data };
  }

  @ApiBearerAuth('access-token')
  @Put('services/:id/workers')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Assign workers to a service' })
  async assignWorkers(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(assignServiceWorkersSchema))
    body: AssignServiceWorkersInput,
  ) {
    const data = await this.servicesService.assignWorkers(
      id,
      user.id,
      body.workerIds,
    );
    return { message: 'Service stylists updated', data };
  }

  @ApiBearerAuth('access-token')
  @Delete('services/:id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Delete or deactivate a service' })
  async deleteService(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
  ) {
    const data = await this.servicesService.deleteService(id, user.id);
    return { message: 'Service removed', data };
  }
}

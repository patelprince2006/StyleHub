import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CreateSalonInput,
  createSalonSchema,
  UpdateSalonInput,
  updateSalonSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { SalonsService } from './salons.service';

@ApiTags('Salons')
@ApiBearerAuth('access-token')
@Controller('salons')
export class SalonsController {
  constructor(private readonly salonsService: SalonsService) {}

  @Post()
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Register a new salon (initial status: PENDING)' })
  async createSalon(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createSalonSchema)) body: CreateSalonInput,
  ) {
    const salon = await this.salonsService.createSalon(user.id, body);
    return {
      message: 'Salon submitted for administrator verification',
      data: salon,
    };
  }

  @Get('my')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'List salons owned by the authenticated salon owner' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMySalons(
    @CurrentUser() user: RequestUser,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.salonsService.getMySalons(
      user.id,
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get salon details (enforces verification & role access)' })
  async getSalonById(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    const salon = await this.salonsService.getSalonById(id, {
      id: user.id,
      role: user.role,
    });
    return { data: salon };
  }

  @Patch(':id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Update owned salon details and business hours' })
  async updateSalon(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateSalonSchema)) body: UpdateSalonInput,
  ) {
    const salon = await this.salonsService.updateSalon(id, user.id, body);
    return {
      message: 'Salon details updated successfully',
      data: salon,
    };
  }
}

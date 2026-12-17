import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CreateSalonHolidayInput,
  createSalonHolidaySchema,
  CreateWorkerLeaveInput,
  createWorkerLeaveSchema,
  UpdateWorkerScheduleInput,
  updateWorkerScheduleSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AvailabilityService } from './availability.service';

@ApiTags('Availability')
@Controller()
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Public()
  @Get('salons/:id/availability')
  @ApiOperation({
    summary:
      'Get real-time bookable time slots in Asia/Kolkata for a salon, date, service, and optional worker',
  })
  @ApiQuery({ name: 'date', required: true, example: '2026-12-20' })
  @ApiQuery({ name: 'serviceId', required: true })
  @ApiQuery({ name: 'workerId', required: false })
  async getSalonAvailability(
    @Param('id') salonId: string,
    @Query('date') date?: string,
    @Query('serviceId') serviceId?: string,
    @Query('workerId') workerId?: string,
  ) {
    if (!date || !serviceId) {
      throw new BadRequestException('Both date (YYYY-MM-DD) and serviceId are required');
    }
    const data = await this.availabilityService.getAvailableSlots({
      salonId,
      date,
      serviceId,
      workerId: workerId || undefined,
    });
    return { data };
  }

  @Public()
  @Get('salons/:id/holidays')
  @ApiOperation({ summary: 'List salon holidays and special hours' })
  async getSalonHolidays(@Param('id') salonId: string) {
    const data = await this.availabilityService.getSalonHolidays(salonId);
    return { data };
  }

  @ApiBearerAuth('access-token')
  @Post('salons/:id/holidays')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Add or update a salon holiday or special hours date' })
  async upsertSalonHoliday(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createSalonHolidaySchema))
    body: CreateSalonHolidayInput,
  ) {
    const data = await this.availabilityService.upsertSalonHoliday(
      salonId,
      user.id,
      body,
    );
    return { message: 'Salon holiday schedule saved', data };
  }

  @ApiBearerAuth('access-token')
  @Delete('salons/:id/holidays/:holidayId')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Remove a salon holiday / blocked date' })
  async deleteSalonHoliday(
    @Param('id') salonId: string,
    @Param('holidayId') holidayId: string,
    @CurrentUser() user: RequestUser,
  ) {
    const data = await this.availabilityService.deleteSalonHoliday(
      salonId,
      holidayId,
      user.id,
    );
    return { message: 'Holiday removed', data };
  }

  @ApiBearerAuth('access-token')
  @Put('workers/:id/schedule')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Set weekly working hours and breaks for a worker' })
  async updateWorkerSchedule(
    @Param('id') workerId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateWorkerScheduleSchema))
    body: UpdateWorkerScheduleInput,
  ) {
    const data = await this.availabilityService.updateWorkerSchedule(
      workerId,
      { id: user.id, role: user.role },
      body,
    );
    return { message: 'Worker weekly schedule updated', data };
  }

  @ApiBearerAuth('access-token')
  @Post('workers/:id/leaves')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Mark worker leave dates' })
  async createWorkerLeave(
    @Param('id') workerId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createWorkerLeaveSchema))
    body: CreateWorkerLeaveInput,
  ) {
    const data = await this.availabilityService.createWorkerLeave(
      workerId,
      { id: user.id, role: user.role },
      body,
    );
    return { message: 'Leave scheduled successfully', data };
  }

  @ApiBearerAuth('access-token')
  @Delete('workers/:id/leaves/:leaveId')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Remove a scheduled worker leave' })
  async deleteWorkerLeave(
    @Param('id') workerId: string,
    @Param('leaveId') leaveId: string,
    @CurrentUser() user: RequestUser,
  ) {
    const data = await this.availabilityService.deleteWorkerLeave(
      workerId,
      leaveId,
      { id: user.id, role: user.role },
    );
    return { message: 'Leave removed', data };
  }
}

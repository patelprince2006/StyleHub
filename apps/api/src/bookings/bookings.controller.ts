import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { BookingStatus } from '@prisma/client';
import {
  CancelBookingInput,
  cancelBookingSchema,
  CreateBookingInput,
  createBookingSchema,
  RejectBookingInput,
  rejectBookingSchema,
  RescheduleBookingInput,
  rescheduleBookingSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { BookingsService } from './bookings.service';

@ApiTags('Bookings')
@ApiBearerAuth('access-token')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary:
      'Create a new appointment (Asia/Kolkata, transactional overlap protection, initial status: PENDING)',
  })
  async createBooking(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createBookingSchema)) body: CreateBookingInput,
  ) {
    const data = await this.bookingsService.createBooking(user.id, body);
    return {
      message: 'Appointment request submitted successfully',
      data,
    };
  }

  @Get('changes')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'My pending proposals, rescheduling history and waitlist' })
  changes(@CurrentUser() user: RequestUser) {
    return this.bookingsService.alerts(user.id);
  }

  @Patch('changes/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Confirm or decline a proposed appointment change' })
  decide(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(z.object({ accept: z.boolean() }))) body: { accept: boolean },
  ) {
    return this.bookingsService.decide(id, user.id, body.accept);
  }

  @Post('waitlist')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Subscribe or unsubscribe to a service date' })
  wait(
    @CurrentUser() user: RequestUser,
    @Body(
      new ZodValidationPipe(
        z.object({ serviceId: z.string().min(1), day: z.string().date(), active: z.boolean() }),
      ),
    )
    body: { serviceId: string; day: string; active: boolean },
  ) {
    return this.bookingsService.wait(user.id, body.serviceId, body.day, body.active);
  }

  @Get('my')
  @Roles(UserRole.CUSTOMER, UserRole.WORKER, UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'List bookings for the authenticated user' })
  @ApiQuery({ name: 'status', required: false, enum: BookingStatus })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMyBookings(
    @CurrentUser() user: RequestUser,
    @Query('status') status?: BookingStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.bookingsService.getMyBookings(
      { id: user.id, role: user.role },
      {
        status,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
      },
    );
  }

  @Get('salon/:salonId/overview')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Get live database booking counts, daily earnings & 7-day overview' })
  async getSalonOverview(@Param('salonId') salonId: string, @CurrentUser() user: RequestUser) {
    const data = await this.bookingsService.getSalonBookingOverview(salonId, {
      id: user.id,
      role: user.role,
    });
    return { data };
  }

  @Get('salon/:salonId')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'List bookings for an owned or assigned salon' })
  @ApiQuery({ name: 'status', required: false, enum: BookingStatus })
  @ApiQuery({ name: 'date', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSalonBookings(
    @Param('salonId') salonId: string,
    @CurrentUser() user: RequestUser,
    @Query('status') status?: BookingStatus,
    @Query('date') date?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.bookingsService.getSalonBookings(
      salonId,
      { id: user.id, role: user.role },
      {
        status,
        date,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 30,
      },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking details (authorized participants only)' })
  async getBookingById(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    const data = await this.bookingsService.getBookingById(id, {
      id: user.id,
      role: user.role,
    });
    return { data };
  }

  @Patch(':id/accept')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Accept a PENDING booking and notify customer via Socket.IO' })
  async acceptBooking(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    const data = await this.bookingsService.acceptBooking(id, {
      id: user.id,
      role: user.role,
    });
    return { message: 'Booking accepted', data };
  }

  @Patch(':id/reject')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Reject a booking with reason and notify customer via Socket.IO' })
  async rejectBooking(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(rejectBookingSchema)) body: RejectBookingInput,
  ) {
    const data = await this.bookingsService.rejectBooking(
      id,
      { id: user.id, role: user.role },
      body,
    );
    return { message: 'Booking rejected', data };
  }

  @Patch(':id/cancel')
  @Roles(UserRole.CUSTOMER, UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Cancel a booking (enforces salon cancellation policy for customers)' })
  async cancelBooking(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(cancelBookingSchema)) body: CancelBookingInput,
  ) {
    const data = await this.bookingsService.cancelBooking(
      id,
      { id: user.id, role: user.role },
      body,
    );
    return { message: 'Booking cancelled', data };
  }

  @Patch(':id/reschedule')
  @Roles(UserRole.CUSTOMER, UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({
    summary: 'Reschedule a booking with transactional availability & overlap checks',
  })
  async rescheduleBooking(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(rescheduleBookingSchema))
    body: RescheduleBookingInput,
  ) {
    const data = await this.bookingsService.rescheduleBooking(
      id,
      { id: user.id, role: user.role },
      body,
    );
    return {
      message:
        user.role === UserRole.CUSTOMER
          ? 'Booking rescheduled successfully'
          : 'Customer confirmation requested',
      data,
    };
  }

  @Get(':id/alternatives')
  @Roles(UserRole.SALON_OWNER,UserRole.WORKER)
  @ApiOperation({summary:'All qualified workers and times for the original appointment duration'})
  async alternatives(@Param('id') id:string,@CurrentUser() user:RequestUser,@Query('date',new ZodValidationPipe(z.string().date())) date:string){
    return {data:await this.bookingsService.alternatives(id,user,date)};
  }

  @Patch(':id/no-show')
  @Roles(UserRole.SALON_OWNER,UserRole.WORKER)
  @ApiOperation({summary:'Report a missed accepted appointment after its scheduled end'})
  async noShow(@Param('id') id:string,@CurrentUser() user:RequestUser){
    return {data:await this.bookingsService.noShow(id,user)};
  }

  @Patch(':id/complete')
  @Roles(UserRole.SALON_OWNER, UserRole.WORKER)
  @ApiOperation({ summary: 'Mark an ACCEPTED booking as COMPLETED' })
  async completeBooking(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    const data = await this.bookingsService.completeBooking(id, {
      id: user.id,
      role: user.role,
    });
    return { message: 'Booking marked as completed', data };
  }
}

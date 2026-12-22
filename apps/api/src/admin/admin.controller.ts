import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { UserRole as PrismaUserRole, VerificationStatus } from '@prisma/client';
import {
  RejectSalonInput,
  rejectSalonSchema,
  SuspendSalonInput,
  suspendSalonSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

@ApiTags('Admin')
@ApiBearerAuth('access-token')
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('business')
  @ApiOperation({summary:'Platform business volume, complaints and campaign oversight'})
  business(){return this.adminService.business()}

  @Patch('campaigns/:id/disable')
  @ApiOperation({summary:'Disable a campaign and record the administrator action'})
  disable(@Param('id') id:string,@CurrentUser('id') adminId:string){return this.adminService.disableCampaign(id,adminId)}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get platform overview metrics, recent users, salons, and audit log' })
  async getDashboard() {
    const data = await this.adminService.getDashboard();
    return { data };
  }

  @Get('salons')
  @ApiOperation({ summary: 'List and filter all registered salons for verification management' })
  @ApiQuery({ name: 'status', required: false, enum: VerificationStatus })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSalons(
    @Query('status') status?: VerificationStatus,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getSalons({
      status,
      category,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 15,
    });
  }

  @Get('users')
  @ApiOperation({ summary: 'List and filter platform users' })
  @ApiQuery({ name: 'role', required: false, enum: PrismaUserRole })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getUsers(
    @Query('role') role?: PrismaUserRole,
    @Query('isActive') isActive?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getUsers({
      role,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 15,
    });
  }

  @Patch('salons/:id/approve')
  @ApiOperation({ summary: 'Approve a pending or rejected salon registration' })
  async approveSalon(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    const salon = await this.adminService.approveSalon(id, adminId);
    return {
      message: `Salon "${salon.name}" has been approved`,
      data: salon,
    };
  }

  @Patch('salons/:id/reject')
  @ApiOperation({ summary: 'Reject a salon registration with a reason' })
  async rejectSalon(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body(new ZodValidationPipe(rejectSalonSchema)) body: RejectSalonInput,
  ) {
    const salon = await this.adminService.rejectSalon(id, adminId, body.reason);
    return {
      message: `Salon "${salon.name}" has been rejected`,
      data: salon,
    };
  }

  @Patch('salons/:id/suspend')
  @ApiOperation({ summary: 'Suspend an active or approved salon account' })
  async suspendSalon(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body(new ZodValidationPipe(suspendSalonSchema)) body: SuspendSalonInput,
  ) {
    const salon = await this.adminService.suspendSalon(id, adminId, body?.reason);
    return {
      message: `Salon "${salon.name}" has been suspended`,
      data: salon,
    };
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Activate or deactivate a platform user account' })
  async toggleUserStatus(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body() body: { isActive: boolean },
  ) {
    const user = await this.adminService.toggleUserStatus(
      id,
      adminId,
      Boolean(body?.isActive),
    );
    return {
      message: `User account ${user.isActive ? 'activated' : 'deactivated'}`,
      data: user,
    };
  }
}

import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CreateSalonInput,
  createSalonSchema,
  UpdateSalonInput,
  updateSalonSchema,
  UpdateSalonStatusInput,
  updateSalonStatusSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { SalonsService } from './salons.service';

function parseFiniteNumber(value?: string): number | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

@ApiTags('Salons')
@Controller('salons')
export class SalonsController {
  constructor(private readonly salonsService: SalonsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'Discover approved salons with search, filters (distance, rating, price, openNow, availableNow, services, gender), and sorting',
  })
  async discoverSalons(
    @CurrentUser() user?: RequestUser,
    @Query('search') search?: string,
    @Query('city') city?: string,
    @Query('category') category?: string,
    @Query('genderFocus') genderFocus?: string,
    @Query('minRating') minRating?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('openNow') openNow?: string,
    @Query('availableNow') availableNow?: string,
    @Query('haircutSpecialist') haircutSpecialist?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('sort') sort?: 'nearest' | 'rating' | 'price' | 'popular',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.salonsService.discoverSalons(
      {
        search,
        city,
        category,
        genderFocus,
        minRating: parseFiniteNumber(minRating),
        maxPrice: parseFiniteNumber(maxPrice),
        openNow: openNow === 'true',
        availableNow: availableNow === 'true',
        haircutSpecialist: haircutSpecialist === 'true',
        lat: parseFiniteNumber(lat),
        lng: parseFiniteNumber(lng),
        radiusKm: parseFiniteNumber(radiusKm),
        sort,
        page: parseFiniteNumber(page) ?? 1,
        limit: parseFiniteNumber(limit) ?? 12,
      },
      user?.id,
    );
  }

  @Public()
  @Get('nearby')
  @ApiOperation({
    summary: 'Find nearest approved salons using geolocation / Haversine with smart fallback',
  })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  @ApiQuery({ name: 'radiusKm', required: false, type: Number })
  @ApiQuery({ name: 'city', required: false, type: String })
  async getNearbySalons(
    @CurrentUser() user?: RequestUser,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('city') city?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.salonsService.findNearbySalons({
      lat: parseFiniteNumber(lat),
      lng: parseFiniteNumber(lng),
      radiusKm: parseFiniteNumber(radiusKm) ?? 25,
      city,
      page: parseFiniteNumber(page) ?? 1,
      limit: parseFiniteNumber(limit) ?? 12,
      requesterId: user?.id,
    });
  }

  @ApiBearerAuth('access-token')
  @Post()
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Register a new salon (published immediately; admins may moderate)' })
  async createSalon(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createSalonSchema)) body: CreateSalonInput,
  ) {
    const salon = await this.salonsService.createSalon(user.id, body);
    return {
      message: 'Salon registered and is now live for customers to discover and book',
      data: salon,
    };
  }

  @ApiBearerAuth('access-token')
  @Get('branches')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Compare owned branches by lifetime booking value, stock and staffing' })
  branches(@CurrentUser() user: RequestUser) {
    return this.salonsService.branches(user.id);
  }

  @ApiBearerAuth('access-token')
  @Get('my')
  @ApiQuery({ name: 'branchId', required: false, type: String })
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'List salons owned by the authenticated salon owner' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getMySalons(
    @Query('branchId') branchId: string | undefined,
    @CurrentUser() user: RequestUser,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.salonsService.getMySalons(
      user.id,
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
      branchId,
    );
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get salon details (public for APPROVED; RBAC for others)' })
  async getSalonById(@Param('id') id: string, @CurrentUser() user?: RequestUser) {
    const salon = await this.salonsService.getSalonById(
      id,
      user ? { id: user.id, role: user.role } : undefined,
    );
    return { data: salon };
  }

  @ApiBearerAuth('access-token')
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

  @ApiBearerAuth('access-token')
  @Patch(':id/status')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Toggle salon operational status (OPEN, CLOSED, TEMPORARILY_CLOSED)' })
  async updateSalonStatus(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateSalonStatusSchema)) body: UpdateSalonStatusInput,
  ) {
    const salon = await this.salonsService.updateOperationalStatus(id, user.id, body);
    return {
      message: `Salon status updated to ${body.operationalStatus}`,
      data: salon,
    };
  }
}

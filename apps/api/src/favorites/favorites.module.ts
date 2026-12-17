import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { VerificationStatus } from '@prisma/client';
import { UserRole } from '@stylehub/shared';
import { AvailabilityService } from '../availability/availability.service';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FavoritesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  async listFavorites(userId: string) {
    const favs = await this.prisma.favorite.findMany({
      where: { userId },
      include: {
        salon: {
          include: {
            workingHours: true,
            holidays: true,
            services: {
              where: { isActive: true },
              orderBy: { price: 'asc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return favs.map((f) => {
      const openState = this.availabilityService.computeSalonOpenState(f.salon);
      const prices = f.salon.services.map((s) => s.price);
      return {
        ...f,
        salon: {
          ...f.salon,
          isCurrentlyOpen: openState.isCurrentlyOpen,
          statusLabel: openState.statusLabel,
          startingPrice: prices.length > 0 ? Math.min(...prices) : null,
          isFavorite: true,
        },
      };
    });
  }

  async addFavorite(userId: string, salonId: string) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, verificationStatus: true, isActive: true },
    });
    if (!salon || !salon.isActive) {
      throw new NotFoundException('Salon not found');
    }
    if (salon.verificationStatus !== VerificationStatus.APPROVED) {
      throw new ForbiddenException('Only approved salons can be saved to favorites');
    }

    return this.prisma.favorite.upsert({
      where: { userId_salonId: { userId, salonId } },
      create: { userId, salonId },
      update: {},
    });
  }

  async removeFavorite(userId: string, salonId: string) {
    await this.prisma.favorite.deleteMany({
      where: { userId, salonId },
    });
    return { removed: true };
  }
}

@ApiTags('Favorites')
@ApiBearerAuth('access-token')
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'List favorite salons for the authenticated customer' })
  async listFavorites(@CurrentUser() user: RequestUser) {
    const data = await this.favoritesService.listFavorites(user.id);
    return { data };
  }

  @Post(':salonId')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Save a salon to customer favorites' })
  async addFavorite(
    @CurrentUser() user: RequestUser,
    @Param('salonId') salonId: string,
  ) {
    const data = await this.favoritesService.addFavorite(user.id, salonId);
    return { message: 'Salon added to favorites', data };
  }

  @Delete(':salonId')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Remove a salon from customer favorites' })
  async removeFavorite(
    @CurrentUser() user: RequestUser,
    @Param('salonId') salonId: string,
  ) {
    const data = await this.favoritesService.removeFavorite(user.id, salonId);
    return { message: 'Salon removed from favorites', data };
  }
}

@Module({
  controllers: [FavoritesController],
  providers: [FavoritesService],
  exports: [FavoritesService],
})
export class FavoritesModule {}

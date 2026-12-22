import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Module,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { UserRole } from '@stylehub/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
const photo = z
  .string()
  .max(1024)
  .regex(
    /^https:\/\/res[.]cloudinary[.]com\/[a-zA-Z0-9_-]+\/image\/upload\/[a-zA-Z0-9_./%-]+[.](?:jpe?g|webp|png)$/i,
  );
export const publication = z
  .object({
    title: z.string().trim().min(2).max(80),
    category: z.string().trim().min(2).max(48),
    description: z.string().trim().max(600),
    tags: z.array(z.string().trim().min(1).max(48)).max(12),
    photo,
    before: photo.optional(),
    consent: z.literal(true),
  })
  .strict();
@ApiBearerAuth('access-token')
@ApiTags('Stylist portfolios')
@Controller('portfolios')
export class PortfolioController {
  constructor(private db: PrismaService) {}
  @Public()
  @Get('salon/:id')
  @ApiOperation({
    summary:
      'Active stylists, completed service reviews and published photographs',
  })
  gallery(@Param('id') salonId: string, @CurrentUser() user?: RequestUser) {
    return this.db.workerProfile.findMany({
      where: {
        salonId,
        user: { isActive: true },
        salon: { isActive: true, verificationStatus: 'APPROVED' },
      },
      select: {
        id: true,
        experience: true,
        specialization: true,
        averageRating: true,
        user: { select: { name: true } },
        portfolio: {
          where: { published: true },
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
        reviews: {
          where: { booking: { status: 'COMPLETED' } },
          select: { id: true, comment: true, rating: true },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            bookings: { where: { status: 'COMPLETED' } },
            savedBy: { where: { customerId: user?.id ?? '' } },
          },
        },
      },
    });
  }
  @Roles(UserRole.WORKER)
  @Post()
  @ApiOperation({
    summary: 'Publish work with stylist attestation of photo consent',
  })
  async publish(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(publication)) body: z.infer<typeof publication>,
  ) {
    const worker = await this.db.workerProfile.findFirst({
      where: { userId: user.id, user: { isActive: true } },
    });
    if (!worker) throw new ForbiddenException();
    const { consent, ...data } = body;
    return this.db.workerPortfolio.create({
      data: { ...data, workerId: worker.id, consentAt: new Date() },
    });
  }
  @Roles(UserRole.WORKER)
  @Delete(':id')
  @ApiOperation({ summary: 'Withdraw an image from public display' })
  withdraw(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.db.workerPortfolio.update({
      where: { id, worker: { userId: user.id } },
      data: { published: false },
      select: { id: true },
    });
  }
  @Roles(UserRole.CUSTOMER)
  @Put('favorite/:id')
  @ApiOperation({ summary: 'Save or remove a stylist' })
  async favorite(
    @CurrentUser() user: RequestUser,
    @Param('id') workerId: string,
    @Body(new ZodValidationPipe(z.object({ save: z.boolean() })))
    body: { save: boolean },
  ) {
    const key = { customerId: user.id, workerId };
    if (!body.save) return this.db.savedStylist.deleteMany({ where: key });
    if (
      !(await this.db.workerProfile.count({
        where: {
          id: workerId,
          user: { isActive: true },
          salon: { isActive: true, verificationStatus: 'APPROVED' },
        },
      }))
    )
      throw new ForbiddenException();
    return this.db.savedStylist.upsert({
      where: { customerId_workerId: key },
      create: key,
      update: {},
    });
  }
}
@Module({ controllers: [PortfolioController] })
export class PortfolioModule {}

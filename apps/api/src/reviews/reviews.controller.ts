import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CreateReviewInput, createReviewSchema, UserRole } from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ReviewsService } from './reviews.service';

@ApiTags('Reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('salons/:id/reviews')
  @ApiOperation({ summary: 'List verified customer reviews for a salon' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async listBySalon(
    @Param('id') salonId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reviewsService.listBySalon(
      salonId,
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
    );
  }

  @ApiBearerAuth('access-token')
  @Post('reviews')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Submit a review for a salon or completed booking' })
  async createReview(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(createReviewSchema)) body: CreateReviewInput,
  ) {
    const data = await this.reviewsService.createReview(user.id, body);
    return { message: 'Review published successfully', data };
  }
}

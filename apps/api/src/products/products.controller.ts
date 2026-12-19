import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  AddToCartInput,
  addToCartSchema,
  BuyNowProductInput,
  buyNowProductSchema,
  UpdateCartItemInput,
  updateCartItemSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ProductsService } from './products.service';

@ApiTags('Products & Marketplace')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse real salon & partner haircare products' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'hairstyle', required: false })
  @ApiQuery({ name: 'hairType', required: false })
  async listProducts(
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('hairstyle') hairstyle?: string,
    @Query('hairType') hairType?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.productsService.listProducts({
      search,
      category,
      hairstyle,
      hairType,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('cart')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get authenticated customer shopping cart' })
  async getCart(@CurrentUser() user: RequestUser) {
    const data = await this.productsService.getCart(user.id);
    return { data };
  }

  @Post('cart')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Add a product to shopping cart' })
  async addToCart(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(addToCartSchema)) body: AddToCartInput,
  ) {
    const data = await this.productsService.addToCart(user.id, body);
    return { message: 'Added to cart', data };
  }

  @Patch('cart/:itemId')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Update cart item quantity' })
  async updateCartItem(
    @CurrentUser() user: RequestUser,
    @Param('itemId') itemId: string,
    @Body(new ZodValidationPipe(updateCartItemSchema)) body: UpdateCartItemInput,
  ) {
    const data = await this.productsService.updateCartItem(user.id, itemId, body);
    return { message: 'Cart updated', data };
  }

  @Delete('cart/:itemId')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Remove item from cart' })
  async removeCartItem(
    @CurrentUser() user: RequestUser,
    @Param('itemId') itemId: string,
  ) {
    const data = await this.productsService.removeCartItem(user.id, itemId);
    return { message: 'Item removed from cart', data };
  }

  @Post('cart/checkout')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Checkout cart and create confirmed product order' })
  async checkoutCart(
    @CurrentUser() user: RequestUser,
    @Body() body?: { shippingAddress?: string },
  ) {
    const data = await this.productsService.checkoutCart(
      user.id,
      body?.shippingAddress,
    );
    return { message: 'Order placed successfully', data };
  }

  @Post('buy-now')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Instant Buy Now checkout for a single product' })
  async buyNow(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(buyNowProductSchema)) body: BuyNowProductInput,
  ) {
    const data = await this.productsService.buyNow(user.id, body);
    return { message: 'Order confirmed', data };
  }

  @Get('orders/my')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'List authenticated customer orders' })
  async listMyOrders(@CurrentUser() user: RequestUser) {
    const data = await this.productsService.listOrders(user.id);
    return { data };
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get product details by ID' })
  async getProductById(@Param('id') id: string) {
    const data = await this.productsService.getProductById(id);
    return { data };
  }
}

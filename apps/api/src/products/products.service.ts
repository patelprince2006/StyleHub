import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AddToCartInput, BuyNowProductInput, UpdateCartItemInput } from '@stylehub/shared';
import { RazorpayService } from '../memberships/memberships.module';
import { deduct } from './stock';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService, private readonly gateway?: RazorpayService) {}

  async listProducts(params: {
    search?: string;
    category?: string;
    hairstyle?: string;
    hairType?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(params.page ?? 1, 1);
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);

    const all = await this.prisma.product.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        ...(params.category && params.category !== 'All' ? { category: params.category } : {}),
      },
      include: {
        salon: { select: { id: true, name: true, city: true } },
      },
      orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
    });

    const search = params.search?.trim().toLowerCase();
    const hairstyle = params.hairstyle?.trim().toLowerCase();
    const hairType = params.hairType?.trim().toUpperCase();

    const filtered = all.filter((p) => {
      if (search) {
        const hay =
          `${p.name} ${p.brand} ${p.category} ${p.description} ${(p.suitableHairstyles || []).join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (hairstyle) {
        const styles = (p.suitableHairstyles || []).map((s: string) => s.toLowerCase());
        const hay = `${p.name} ${p.description}`.toLowerCase();
        if (
          !styles.some((s: string) => s.includes(hairstyle) || hairstyle.includes(s)) &&
          !hay.includes(hairstyle)
        ) {
          return false;
        }
      }
      if (hairType) {
        const types = (p.suitableHairTypes || []).map((t: string) => t.toUpperCase());
        if (!types.includes(hairType)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const start = (page - 1) * limit;
    return {
      data: filtered.slice(start, start + limit),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    };
  }

  async getProductById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        salon: { select: { id: true, name: true, city: true } },
      },
    });
    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async getCart(userId: string) {
    return this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            salon: { select: { id: true, name: true, city: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addToCart(userId: string, input: AddToCartInput) {
    const product = await this.prisma.product.findUnique({
      where: { id: input.productId },
    });
    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }
    if (product.stock < input.quantity) {
      throw new BadRequestException(`Only ${product.stock} unit(s) available in stock.`);
    }

    const existing = await this.prisma.cartItem.findUnique({
      where: {
        userId_productId: { userId, productId: input.productId },
      },
    });

    if (existing) {
      const nextQty = Math.min(existing.quantity + input.quantity, product.stock);
      return this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: nextQty },
        include: { product: true },
      });
    }

    return this.prisma.cartItem.create({
      data: {
        userId,
        productId: input.productId,
        quantity: input.quantity,
      },
      include: { product: true },
    });
  }

  async updateCartItem(userId: string, itemId: string, input: UpdateCartItemInput) {
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { product: true },
    });
    if (!item || item.userId !== userId) {
      throw new NotFoundException('Cart item not found');
    }
    if (item.product.stock < input.quantity) {
      throw new BadRequestException(`Only ${item.product.stock} unit(s) left in stock.`);
    }
    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: input.quantity },
      include: { product: true },
    });
  }

  async removeCartItem(userId: string, itemId: string) {
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
    });
    if (!item || item.userId !== userId) {
      throw new NotFoundException('Cart item not found');
    }
    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return { deleted: true, id: itemId };
  }

  async buyNow(userId: string, input: BuyNowProductInput) {
    const product = await this.prisma.product.findUnique({
      where: { id: input.productId },
    });
    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }
    if (product.stock < input.quantity) {
      throw new BadRequestException(`Insufficient stock (${product.stock} available).`);
    }

    const orderCode = `ORD-${Date.now().toString().slice(-5)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    return this.prisma.$transaction(async (tx) => {
      await deduct(tx, product.id, input.quantity, userId, orderCode, 'SALE', product.salonId);

      return tx.productOrder.create({
        data: {
          orderCode,
          userId,
          totalAmount: product.price * input.quantity,
          status: this.gateway?.enabled && product.salonId && product.price >= 1 ? 'AWAITING_PAYMENT' : 'CONFIRMED',
          shippingAddress: input.shippingAddress ?? null,
          items: {
            create: [
              {
                productId: product.id,
                productNameSnapshot: product.name,
                unitPriceSnapshot: product.price,
                quantity: input.quantity,
              },
            ],
          },
        },
        include: { items: true },
      });
    });
  }

  async checkoutCart(userId: string, shippingAddress?: string) {
    const cartItems = await this.prisma.cartItem.findMany({
      where: { userId },
      include: { product: true },
    });
    if (cartItems.length === 0) {
      throw new BadRequestException('Your cart is empty.');
    }

    for (const item of cartItems) {
      if (!item.product.isActive || item.product.stock < item.quantity) {
        throw new BadRequestException(
          `${item.product.name} does not have enough stock (${item.product.stock} left).`,
        );
      }
    }

    const totalAmount = cartItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );
    const orderCode = `ORD-${Date.now().toString().slice(-5)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    return this.prisma.$transaction(async (tx) => {
      for (const item of cartItems.sort((a, b) => a.productId.localeCompare(b.productId))) {
        const taken = await tx.cartItem.deleteMany({
          where: { id: item.id, userId, quantity: item.quantity, updatedAt: item.updatedAt },
        });
        if (!taken.count) throw new BadRequestException('Cart has changed. Refresh and retry.');
        await deduct(
          tx,
          item.productId,
          item.quantity,
          userId,
          orderCode,
          'SALE',
          item.product.salonId,
        );
      }

      const order = await tx.productOrder.create({
        data: {
          orderCode,
          userId,
          totalAmount,
          status: this.gateway?.enabled && totalAmount >= 1 && cartItems[0].product.salonId && cartItems.every(i => i.product.salonId === cartItems[0].product.salonId) ? 'AWAITING_PAYMENT' : 'CONFIRMED',
          shippingAddress: shippingAddress ?? null,
          items: {
            create: cartItems.map((item) => ({
              productId: item.productId,
              productNameSnapshot: item.product.name,
              unitPriceSnapshot: item.product.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      return order;
    });
  }

  async listOrders(userId: string) {
    return this.prisma.productOrder.findMany({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Prisma, StaffRole } from '@prisma/client';
import { UserRole } from '@stylehub/shared';
import { z } from 'zod';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { deduct } from '../products/stock';
import { PrismaService } from '../prisma/prisma.service';

const movement = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('receipt'),
      supplier: z.string().trim().min(1).max(80),
      batch: z.string().trim().min(1).max(64),
      expires: z.string().date().optional(),
      quantity: z.number().int().min(1).max(100000),
      cost: z.number().min(0).max(100000000),
      threshold: z.number().int().min(0).max(100000),
    })
    .strict(),
  z
    .object({
      kind: z.literal('transfer'),
      destination: z.string().min(1),
      quantity: z.number().int().min(1).max(100000),
      reference: z.string().uuid(),
    })
    .strict(),
]);
const adjustment = z
  .object({
    productId: z.string().min(1),
    delta: z
      .number()
      .int()
      .min(-100000)
      .max(100000)
      .refine((n) => n !== 0),
    reason: z.string().trim().min(3).max(160),
  })
  .strict();
const assignment = z
  .object({ workerId: z.string().min(1), role: z.nativeEnum(StaffRole) })
  .strict();

export async function branchRole(
  tx: Prisma.TransactionClient,
  salonId: string,
  user: RequestUser,
) {
  if (user.role === UserRole.SALON_OWNER) {
    if (
      await tx.salon.findFirst({
        where: { id: salonId, ownerId: user.id },
        select: { id: true },
      })
    )
      return 'OWNER';
  } else if (user.role === UserRole.WORKER) {
    const worker = await tx.workerProfile.findFirst({
      where: { userId: user.id, salonId, user: { isActive: true } },
      select: { permission: true },
    });
    if (worker) return worker.permission?.role ?? StaffRole.STYLIST;
  }
  throw new ForbiddenException('No access to this location');
}

@ApiTags('Branch operations')
@ApiBearerAuth('access-token')
@Roles(UserRole.SALON_OWNER, UserRole.WORKER)
@Controller('branches/:id')
export class OperationsController {
  constructor(private db: PrismaService) {}

  @Get('operations')
  @ApiOperation({
    summary:
      'Branch permissions and authorized stock, movement history and staff',
  })
  async overview(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
  ) {
    const role = await branchRole(this.db, salonId, user);
    const manager = role === 'OWNER' || role === 'MANAGER';
    const stock = manager || role === 'INVENTORY_MANAGER';
    const where = { salonId };
    const staff = manager
      ? await this.db.workerProfile.findMany({
          where: { ...where, user: { isActive: true } },
          select: {
            id: true,
            user: { select: { name: true } },
            permission: { select: { role: true } },
          },
          orderBy: { user: { name: 'asc' } },
        })
      : [];
    const products = stock
      ? await this.db.product.findMany({
          where,
          select: {
            id: true,
            name: true,
            stock: true,
            lowStock: true,
            volume: true,
            batches: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              select: {
                batch: true,
                quantity: true,
                cost: true,
                expires: true,
                supplier: { select: { name: true } },
              },
            },
          },
          orderBy: { name: 'asc' },
        })
      : [];
    const history = stock
      ? await this.db.inventoryTransaction.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            product: { select: { name: true } },
            delta: true,
            reason: true,
            createdAt: true,
          },
        })
      : [];
    const salon = await this.db.salon.findUniqueOrThrow({
      where: { id: salonId },
      select: { operationalStatus: true },
    });
    return { role, staff, products, history, ...salon };
  }

  @Patch('role')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({
    summary: 'Assign a location role to an active worker at this location',
  })
  async assign(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(assignment)) input: z.infer<typeof assignment>,
  ) {
    if (
      user.role !== UserRole.SALON_OWNER ||
      !(await this.db.workerProfile.findFirst({
        where: {
          id: input.workerId,
          salonId,
          salon: { ownerId: user.id },
          user: { isActive: true },
        },
        select: { id: true },
      }))
    )
      throw new ForbiddenException('Worker must belong to your branch');
    return this.db.staffPermission.upsert({
      where: { workerId: input.workerId },
      create: input,
      update: { role: input.role },
    });
  }

  @Patch('open')
  @ApiOperation({ summary: 'Open or close the assigned branch' })
  async toggle(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(z.object({ open: z.boolean() }).strict()))
    input: { open: boolean },
  ) {
    const role = await branchRole(this.db, salonId, user);
    if (role !== 'MANAGER' && role !== 'OWNER') throw new ForbiddenException();
    return this.db.salon.update({
      where: { id: salonId },
      data: {
        operationalStatus: input.open ? 'OPEN' : 'CLOSED',
        manualClosureReason: null,
      },
      select: { operationalStatus: true },
    });
  }

  @Post('inventory/:productId')
  @ApiOperation({
    summary:
      'Receive a supplier batch or transfer a matching product between owned branches',
  })
  async move(
    @Param('id') salonId: string,
    @Param('productId') productId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(movement)) input: z.infer<typeof movement>,
  ) {
    return this.db.$transaction(async (tx) => {
      const role = await branchRole(tx, salonId, user);
      if (!['OWNER', 'MANAGER', 'INVENTORY_MANAGER'].includes(role))
        throw new ForbiddenException();
      const p = await tx.product.findFirst({
        where: { id: productId, salonId },
      });
      if (!p) throw new BadRequestException('Product not found');
      const actorId = user.id,
        quantity = input.quantity;
      if (input.kind === 'transfer') {
        if (
          input.destination === salonId ||
          role !== 'OWNER' ||
          (await branchRole(tx, input.destination, user)) !== 'OWNER'
        )
          throw new ForbiddenException();
        const matches = await tx.product.findMany({
          where: {
            salonId: input.destination,
            name: p.name,
            brand: p.brand,
            volume: p.volume,
          },
          take: 2,
        });
        if (matches.length !== 1)
          throw new BadRequestException(
            'Destination needs one matching product with the same name, brand and volume.',
          );
        const target = matches[0];
        await deduct(
          tx,
          productId,
          quantity,
          actorId,
          input.reference,
          'TRANSFER',
          salonId,
        );
        await tx.product.update({
          where: { id: target.id },
          data: { stock: { increment: quantity } },
        });
        return tx.inventoryTransaction.create({
          data: {
            actorId,
            salonId: input.destination,
            productId: target.id,
            reference: input.reference,
            delta: quantity,
            kind: 'TRANSFER',
            reason: 'Received from ' + salonId,
          },
        });
      }
      const name = input.supplier;
      const supplier = await tx.supplier.upsert({
        where: { salonId_name: { salonId, name } },
        create: { salonId, name },
        update: {},
      });
      const batch = await tx.inventoryBatch.create({
        data: {
          supplierId: supplier.id,
          productId,
          batch: input.batch,
          expires: input.expires,
          cost: input.cost,
          quantity,
        },
      });
      await tx.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity }, lowStock: input.threshold },
      });
      return tx.inventoryTransaction.create({
        data: {
          salonId,
          productId,
          actorId,
          reference: batch.id,
          reason: name + ' | ' + input.batch,
          delta: quantity,
          kind: 'STOCK_IN',
        },
      });
    });
  }

  @Post('stock')
  @ApiOperation({ summary: 'Record a signed inventory change and reason' })
  async adjust(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(adjustment)) input: z.infer<typeof adjustment>,
  ) {
    return this.db.$transaction(async (tx) => {
      const role = await branchRole(tx, salonId, user);
      if (!['OWNER', 'MANAGER', 'INVENTORY_MANAGER'].includes(role))
        throw new ForbiddenException();
      const result = await tx.product.updateMany({
        where: {
          id: input.productId,
          salonId,
          stock: { gte: Math.max(0, -input.delta) },
        },
        data: { stock: { increment: input.delta } },
      });
      if (!result.count)
        throw new BadRequestException('Unknown product or insufficient stock');
      return tx.inventoryTransaction.create({
        data: { ...input, salonId, actorId: user.id },
      });
    });
  }
}

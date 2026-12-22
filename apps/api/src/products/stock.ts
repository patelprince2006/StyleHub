import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
export async function deduct(
  tx: Prisma.TransactionClient,
  id: string,
  quantity: number,
  actorId: string,
  reference: string,
  kind: 'SALE' | 'TRANSFER',
  salonId: string | null,
) {
  const changed = await tx.product.updateMany({
    where: {
      id,
      salonId,
      stock: { gte: quantity },
      ...(kind === 'SALE' ? { isActive: true } : {}),
    },
    data: { stock: { decrement: quantity } },
  });
  if (!changed.count)
    throw new ConflictException('Product unavailable or insufficient stock');
  if (!salonId) return;
  const p = await tx.product.findUniqueOrThrow({
    where: { id },
    select: {
      stock: true,
      lowStock: true,
      name: true,
      salon: { select: { ownerId: true } },
    },
  });
  await tx.inventoryTransaction.create({
    data: {
      actorId,
      reference,
      kind,
      reason: kind + ' ' + reference,
      delta: -quantity,
      salonId,
      productId: id,
    },
  });
  if (
    p.salon &&
    p.stock <= p.lowStock &&
    (p.stock + quantity > p.lowStock || p.stock === 0)
  )
    await tx.notification.create({
      data: {
        userId: p.salon.ownerId,
        salonId,
        type: 'SYSTEM',
        title: 'Low stock',
        message: p.name + ' has ' + p.stock + ' units remaining.',
      },
    });
}

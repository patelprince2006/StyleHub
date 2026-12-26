import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Module,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { UserRole } from '@stylehub/shared';
import { Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { UploadsModule } from '../uploads/uploads.module';
import { ownsImage, UploadsService } from '../uploads/uploads.service';

function checkEvidence(ref: string | undefined, authorId: string) {
  if (ref !== undefined && !ownsImage(ref, 'support-evidence', authorId)) {
    throw new ForbiddenException('Invalid support attachment');
  }
}

const message = z.object({
  body: z.string().trim().min(2).max(3000),
  image: z.string().min(1).max(256).optional(),
});
const create = message
  .extend({
    salonId: z.string().min(1),
    category: z.enum([
      'Appointment',
      'Order',
      'Service',
      'Membership',
      'Other',
    ]),
  })
  .strict();
const reply = message
  .extend({
    status: z.nativeEnum(TicketStatus).optional(),
    priority: z.nativeEnum(TicketPriority).optional(),
    assign: z.boolean().optional(),
    escalate: z.boolean().optional(),
  })
  .strict();
export function scope(
  user: RequestUser,
  salonId?: string,
): Prisma.SupportTicketWhereInput {
  switch (user.role) {
    case UserRole.CUSTOMER:
      return { customerId: user.id };
    case UserRole.SALON_OWNER:
      return { salon: { ownerId: user.id }, salonId };
    case UserRole.ADMIN:
      return {};
    default:
      throw new ForbiddenException();
  }
}
@ApiTags('Support')
@ApiBearerAuth('access-token')
@Controller('support')
@Roles(UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SALON_OWNER)
export class SupportController {
  constructor(private db: PrismaService, private uploads: UploadsService) {}

  @Get('messages/:messageId/attachment')
  @Header('Cache-Control', 'private, no-store')
  async attachment(@Param('messageId') id: string, @CurrentUser() user: RequestUser) {
    const record = await this.db.supportMessage.findFirst({
      where: { id, ticket: scope(user) },
      select: { image: true, authorId: true },
    });
    if (!record?.image) throw new ForbiddenException();
    return { url: this.uploads.privateDownload(record.image, 'support-evidence', record.authorId) };
  }

  @Post()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Open a branch support conversation' })
  async create(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(create)) input: z.infer<typeof create>,
  ) {
    const { salonId, category, ...content } = input;
    checkEvidence(content.image, user.id);
    const branch = await this.db.salon.findFirst({
      where: { id: salonId, verificationStatus: 'APPROVED' },
    });
    if (!branch) throw new ForbiddenException();
    return this.db.$transaction(async (tx) => {
      const ticket = await tx.supportTicket.create({
        data: {
          salonId,
          category,
          customerId: user.id,
          messages: { create: { ...content, authorId: user.id } },
        },
      });
      await tx.notification.create({
        data: {
          salonId,
          userId: branch.ownerId,
          title: 'Support request',
          message: category + ' ticket opened',
          type: 'SYSTEM',
        },
      });
      return ticket;
    });
  }
  @Get()
  @ApiOperation({ summary: 'Authorized tickets and counts by status' })
  async list(
    @CurrentUser() user: RequestUser,
    @Query('salonId') id?: string,
    @Query('page') p?: string,
  ) {
    const where = scope(user, id);
    const [tickets, counts] = await Promise.all([
      this.db.supportTicket.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        take: 20,
        skip: Math.max(0, Math.min(50000, Math.floor(Number(p) || 1) - 1)) * 20,
        select: {
          id: true,
          category: true,
          priority: true,
          status: true,
          escalated: true,
          assignee: { select: { name: true } },
          salon: { select: { name: true } },
          messages: {
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              body: true,
              image: true,
              authorId: true,
              createdAt: true,
              author: { select: { name: true, role: true } },
            },
          },
        },
      }),
      this.db.supportTicket.groupBy({
        where,
        by: ['status'],
        _count: { _all: true },
      }),
    ]);
    return {
      counts,
      tickets: tickets.map((ticket) => ({
        ...ticket,
        messages: ticket.messages.map(({ image, authorId, ...item }) => ({
          ...item,
          hasAttachment: Boolean(image && ownsImage(image, 'support-evidence', authorId)),
        })),
      })),
    };
  }
  @Post(':id')
  @ApiOperation({ summary: 'Reply, escalate or triage an authorized ticket' })
  async respond(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(reply)) input: z.infer<typeof reply>,
  ) {
    checkEvidence(input.image, user.id);
    const customer = user.role === UserRole.CUSTOMER;
    if (
      customer &&
      (input.assign || input.status || input.priority || input.escalate)
    )
      throw new ForbiddenException();
    return this.db.$transaction(async (tx) => {
      const t = await tx.supportTicket.findFirst({
        where: { ...scope(user), id },
        include: { salon: { select: { ownerId: true } } },
      });
      if (
        !t ||
        t.status === 'CLOSED' ||
        (t.escalated && user.role === UserRole.SALON_OWNER && input.status)
      )
        throw new ForbiddenException();
      const status = input.status ?? (customer ? 'IN_PROGRESS' : t.status);
      const priority = input.priority ?? t.priority;
      const log = customer
        ? ''
        : ' [' +
          status +
          ' | ' +
          priority +
          (input.assign ? ' | assigned to me' : '') +
          (input.escalate ? ' | escalated' : '') +
          ']';
      const updated = await tx.supportTicket.update({
        where: { id, updatedAt: t.updatedAt },
        data: {
          priority,
          status,
          ...(input.escalate
            ? { escalated: true, assigneeId: null }
            : input.assign
              ? { assigneeId: user.id }
              : {}),
          messages: {
            create: {
              authorId: user.id,
              body: input.body + log,
              image: input.image,
            },
          },
        },
      });
      const recipients = input.escalate
        ? await tx.user.findMany({
            where: { role: 'ADMIN', isActive: true },
            select: { id: true },
          })
        : [];
      const users = new Set([
        customer ? (t.assigneeId ?? t.salon.ownerId) : t.customerId,
        ...recipients.map((a) => a.id),
      ]);
      await tx.notification.createMany({
        data: [...users].map((userId) => ({
          userId,
          salonId: t.salonId,
          type: 'SYSTEM' as const,
          title: 'Support updated',
          message: t.category + ' | ' + status,
        })),
      });
      return updated;
    });
  }
}
@Module({ imports: [UploadsModule], controllers: [SupportController] })
export class SupportModule {}

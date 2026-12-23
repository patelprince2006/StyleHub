import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

interface SocketUserPayload {
  exp: number;
  sub: string;
  email: string;
  role: string;
  name: string;
}

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map((o) => o.trim()),
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const authToken =
        (client.handshake.auth?.token as string | undefined) ||
        client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

      if (!authToken) {
        client.disconnect(true);
        return;
      }

      const secret = this.configService.get<string>('JWT_ACCESS_SECRET');
      const payload = await this.jwtService.verifyAsync<SocketUserPayload>(authToken, {
        secret,
      });

      const account = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { isActive: true, role: true },
      });
      if (!account?.isActive || account.role !== payload.role) {
        client.disconnect(true);
        return;
      }
      const remaining = payload.exp * 1000 - Date.now();
      if (!client.connected || !Number.isFinite(remaining) || remaining <= 0) {
        client.disconnect(true);
        return;
      }
      client.data.expiration = setTimeout(
        () => {
          client.emit('session:expired');
          client.disconnect(true);
        },
        Math.min(remaining, 2147483647),
      );
      client.data.user = payload;
      await client.join(`user:${payload.sub}`);

      // Automatically join salon rooms for owners & assigned workers
      if (payload.role === 'SALON_OWNER') {
        const salons = await this.prisma.salon.findMany({
          where: { ownerId: payload.sub },
          select: { id: true },
        });
        for (const salon of salons) {
          await client.join(`salon:${salon.id}`);
        }
      } else if (payload.role === 'WORKER') {
        const worker = await this.prisma.workerProfile.findUnique({
          where: { userId: payload.sub },
          select: { salonId: true },
        });
        if (worker) {
          await client.join(`salon:${worker.salonId}`);
        }
      }
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    clearTimeout(client.data?.expiration);
    if (client.data?.user?.sub) {
      this.logger.debug(`Socket disconnected for user ${client.data.user.sub}`);
    }
  }

  @SubscribeMessage('salon:join')
  async handleJoinSalon(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { salonId?: string },
  ) {
    const user = client.data?.user as SocketUserPayload | undefined;
    if (!user || !body?.salonId) return { joined: false };

    if (user.role === 'SALON_OWNER') {
      const salon = await this.prisma.salon.findUnique({
        where: { id: body.salonId },
        select: { ownerId: true },
      });
      if (salon?.ownerId === user.sub) {
        await client.join(`salon:${body.salonId}`);
        return { joined: true };
      }
    }
    return { joined: false };
  }

  emitToUser(userId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit(event, payload);
  }

  emitToSalon(salonId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`salon:${salonId}`).emit(event, payload);
  }
}

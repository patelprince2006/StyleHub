'use client';

import { NotificationDto } from '@stylehub/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { attemptRefreshToken, getAccessToken } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const SOCKET_BASE_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:4000');

interface SocketContextValue {
  connected: boolean;
}

const SocketContext = createContext<SocketContextValue>({ connected: false });

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!user || !token) {
      setConnected(false);
      return;
    }

    let disposed = false;
    let connectedBefore = false;
    let handshakeToken = token;
    const socket: Socket = io(`${SOCKET_BASE_URL}/notifications`, {
      auth: (callback) => {
        handshakeToken = getAccessToken() ?? '';
        callback({ token: handshakeToken });
      },
      transports: ['websocket', 'polling'],
      addTrailingSlash: SOCKET_BASE_URL !== '',
      withCredentials: true,
    });

    const refreshQueue = () => {
      void queryClient.invalidateQueries({ queryKey: ['queue'] });
    };
    socket.on('connect', () => {
      setConnected(true);
      refreshQueue();
      if (connectedBefore) {
        for (const key of [
          'notifications',
          'notifications-unread',
          'my-bookings',
          'salon-bookings',
          'salon-overview',
          'changes',
          'salon-availability',
        ])
          void queryClient.invalidateQueries({ queryKey: [key] });
      }
      connectedBefore = true;
    });
    socket.on('session:expired', async () => {
      if (disposed || !getAccessToken()) return;
      const current =
        getAccessToken() === handshakeToken ? await attemptRefreshToken() : getAccessToken();
      if (!disposed && current)
        setTimeout(() => {
          if (!disposed) socket.connect();
        }, 200);
    });
    socket.on('queue:changed', refreshQueue);
    socket.on('disconnect', () => setConnected(false));

    socket.on('notification:new', (notification: NotificationDto) => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      toast({
        variant: 'info',
        title: notification.title,
        message: notification.message,
      });
    });

    socket.on('booking:updated', () => {
      void queryClient.invalidateQueries({ queryKey: ['changes'] });
      void queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['salon-bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['salon-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['salon-availability'] });
    });

    return () => {
      disposed = true;
      socket.disconnect();
      setConnected(false);
    };
  }, [user, queryClient, toast]);

  return <SocketContext.Provider value={{ connected }}>{children}</SocketContext.Provider>;
}

export function useSocketStatus() {
  return useContext(SocketContext);
}
